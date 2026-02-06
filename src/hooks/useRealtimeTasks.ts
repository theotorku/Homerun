import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import type { Task } from "../types";

interface RealtimeTasksState {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

interface UseRealtimeTasksOptions {
  familyId: string | null;
  userId?: string | null;
  statusFilter?: "pending" | "completed" | null;
  myTasksOnly?: boolean;
}

/**
 * Custom hook for managing tasks with real-time updates via Supabase subscriptions.
 *
 * @param options - Configuration options for filtering tasks
 * @returns State object containing tasks, loading state, error, and refresh function
 */
export const useRealtimeTasks = ({
  familyId,
  userId = null,
  statusFilter = null,
  myTasksOnly = false,
}: UseRealtimeTasksOptions): RealtimeTasksState => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Function to fetch tasks based on filters
  const fetchTasks = useCallback(async () => {
    if (!familyId) {
      setTasks([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from("tasks")
        .select(myTasksOnly ? "*, task_assignments!inner(user_id)" : "*")
        .eq("family_id", familyId);

      if (statusFilter) {
        query = query.eq("status", statusFilter);
      }

      if (myTasksOnly && userId) {
        query = query.eq("task_assignments.user_id", userId);
      }

      query = query.order("due_date", { ascending: true, nullsFirst: false });

      const { data, error: fetchError } = await query;

      if (fetchError) {
        throw fetchError;
      }

      setTasks((data as unknown as Task[]) ?? []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch tasks";
      setError(errorMessage);
      console.error("Error fetching tasks:", err);
    } finally {
      setLoading(false);
    }
  }, [familyId, userId, statusFilter, myTasksOnly]);

  // Set up real-time subscription
  useEffect(() => {
    if (!familyId) {
      setTasks([]);
      setLoading(false);
      return;
    }

    // Initial fetch
    fetchTasks();

    // Create a channel for real-time updates
    const channelName = `tasks:family_id=eq.${familyId}`;
    const realtimeChannel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*", // Listen to all events: INSERT, UPDATE, DELETE
          schema: "public",
          table: "tasks",
          filter: `family_id=eq.${familyId}`,
        },
        (payload) => {
          console.log("Real-time task update:", payload);

          if (payload.eventType === "INSERT") {
            // Add new task
            const newTask = payload.new as Task;
            setTasks((prevTasks) => {
              // Check if task already exists to avoid duplicates
              if (prevTasks.some((t) => t.id === newTask.id)) {
                return prevTasks;
              }
              return [...prevTasks, newTask].sort((a, b) => {
                if (!a.due_date) return 1;
                if (!b.due_date) return -1;
                return a.due_date.localeCompare(b.due_date);
              });
            });
          } else if (payload.eventType === "UPDATE") {
            // Update existing task
            const updatedTask = payload.new as Task;
            setTasks((prevTasks) =>
              prevTasks.map((task) =>
                task.id === updatedTask.id ? updatedTask : task
              ).sort((a, b) => {
                if (!a.due_date) return 1;
                if (!b.due_date) return -1;
                return a.due_date.localeCompare(b.due_date);
              })
            );
          } else if (payload.eventType === "DELETE") {
            // Remove deleted task
            const deletedTask = payload.old as Task;
            setTasks((prevTasks) =>
              prevTasks.filter((task) => task.id !== deletedTask.id)
            );
          }
        }
      )
      .subscribe((status) => {
        console.log("Subscription status:", status);
        if (status === "SUBSCRIBED") {
          console.log("Successfully subscribed to real-time updates");
        } else if (status === "CHANNEL_ERROR") {
          setError("Failed to subscribe to real-time updates");
        }
      });

    // Cleanup function
    return () => {
      console.log("Unsubscribing from real-time channel");
      if (realtimeChannel) {
        supabase.removeChannel(realtimeChannel);
      }
    };
  }, [familyId, fetchTasks]);

  // Also listen to task_assignments changes if filtering by user
  useEffect(() => {
    if (!familyId || !myTasksOnly || !userId) {
      return;
    }

    const assignmentsChannelName = `task_assignments:family`;
    const assignmentsChannel = supabase
      .channel(assignmentsChannelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "task_assignments",
        },
        () => {
          // Refetch tasks when assignments change
          console.log("Task assignments changed, refetching tasks");
          fetchTasks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(assignmentsChannel);
    };
  }, [familyId, myTasksOnly, userId, fetchTasks]);

  return {
    tasks,
    loading,
    error,
    refresh: fetchTasks,
  };
};
