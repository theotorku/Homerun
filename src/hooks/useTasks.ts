import { useCallback, useEffect, useState } from "react";
import { useToast } from "@chakra-ui/react";
import { supabase } from "../lib/supabaseClient";
import type { Task } from "../types";

interface TaskFilters {
  familyId?: string;
  userId?: string;
  status?: "pending" | "completed";
  dueDate?: string;
}

interface CreateTaskInput {
  family_id: string;
  title: string;
  description?: string | null;
  priority: "low" | "medium" | "high";
  due_date?: string | null;
  is_recurring: boolean;
  recurrence_rule?: string | null;
  created_by: string;
}

interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  priority?: "low" | "medium" | "high";
  due_date?: string | null;
  is_recurring?: boolean;
  recurrence_rule?: string | null;
}

interface UseTasksReturn {
  tasks: Task[];
  allTasks: Task[];
  myTasks: Task[];
  loading: boolean;
  creating: boolean;
  updating: boolean;
  deleting: boolean;
  markingComplete: boolean;
  createTask: (input: CreateTaskInput, assignees?: string[]) => Promise<Task | null>;
  updateTask: (taskId: string, input: UpdateTaskInput, assignees?: string[]) => Promise<boolean>;
  deleteTask: (taskId: string) => Promise<boolean>;
  markComplete: (taskId: string) => Promise<boolean>;
  refreshTasks: () => Promise<void>;
}

export const useTasks = (filters?: TaskFilters): UseTasksReturn => {
  const toast = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [myTasks, setMyTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [markingComplete, setMarkingComplete] = useState(false);

  const loadTasks = useCallback(async () => {
    if (!filters?.familyId) {
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);

    try {
      // Build base query
      let query = supabase
        .from("tasks")
        .select("*")
        .eq("family_id", filters.familyId);

      // Apply status filter if provided
      if (filters.status) {
        query = query.eq("status", filters.status);
      }

      // Apply due date filter if provided
      if (filters.dueDate) {
        query = query.eq("due_date", filters.dueDate);
      }

      query = query.order("due_date", { ascending: true, nullsFirst: false });

      const { data: tasksData, error: tasksError } = await query;

      if (!mounted) return;

      if (tasksError) {
        toast({ title: tasksError.message, status: "error" });
        setLoading(false);
        return;
      }

      setAllTasks((tasksData as Task[]) ?? []);

      // If userId is provided, also fetch user's tasks
      if (filters.userId) {
        let myTaskQuery = supabase
          .from("tasks")
          .select("*, task_assignments!inner(user_id)")
          .eq("family_id", filters.familyId)
          .eq("task_assignments.user_id", filters.userId);

        if (filters.status) {
          myTaskQuery = myTaskQuery.eq("status", filters.status);
        }

        if (filters.dueDate) {
          myTaskQuery = myTaskQuery.eq("due_date", filters.dueDate);
        }

        myTaskQuery = myTaskQuery.order("due_date", { ascending: true, nullsFirst: false });

        const { data: myTaskData, error: myTaskError } = await myTaskQuery;

        if (!mounted) return;

        if (myTaskError) {
          toast({ title: myTaskError.message, status: "error" });
          setLoading(false);
          return;
        }

        setMyTasks((myTaskData as Task[]) ?? []);
      }

      setTasks((tasksData as Task[]) ?? []);
      setLoading(false);
    } catch (error) {
      if (!mounted) return;
      console.error("Error loading tasks:", error);
      setLoading(false);
    }

    return () => {
      mounted = false;
    };
  }, [filters?.familyId, filters?.userId, filters?.status, filters?.dueDate, toast]);

  useEffect(() => {
    let mounted = true;

    if (mounted) {
      loadTasks();
    }

    return () => {
      mounted = false;
    };
  }, [loadTasks]);

  const createTask = useCallback(
    async (input: CreateTaskInput, assignees: string[] = []): Promise<Task | null> => {
      setCreating(true);

      // Optimistic update
      const optimisticTask: Task = {
        id: `temp-${Date.now()}`,
        ...input,
        description: input.description ?? null,
        due_date: input.due_date ?? null,
        recurrence_rule: input.recurrence_rule ?? null,
        status: "pending" as const,
        completed_at: null,
      };

      setTasks((prev: Task[]) => [...prev, optimisticTask]);
      setAllTasks((prev: Task[]) => [...prev, optimisticTask]);

      try {
        const { data: newTask, error } = await supabase
          .from("tasks")
          .insert({
            family_id: input.family_id,
            title: input.title,
            description: input.description || null,
            priority: input.priority,
            due_date: input.due_date || null,
            is_recurring: input.is_recurring,
            recurrence_rule: input.recurrence_rule || null,
            created_by: input.created_by,
          })
          .select()
          .single();

        if (error || !newTask) {
          // Rollback optimistic update
          setTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== optimisticTask.id));
          setAllTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== optimisticTask.id));
          toast({ title: error?.message ?? "Could not create task", status: "error" });
          setCreating(false);
          return null;
        }

        // Handle assignments
        if (assignees.length > 0) {
          const assignments = assignees.map((user_id) => ({
            task_id: newTask.id,
            user_id,
            assigned_by: input.created_by,
          }));

          const { error: assignError } = await supabase.from("task_assignments").insert(assignments);
          if (assignError) {
            toast({ title: assignError.message, status: "error" });
          }
        }

        // Replace optimistic task with real task
        setTasks((prev: Task[]) => prev.map((t: Task) => (t.id === optimisticTask.id ? (newTask as Task) : t)));
        setAllTasks((prev: Task[]) => prev.map((t: Task) => (t.id === optimisticTask.id ? (newTask as Task) : t)));

        toast({ title: "Task created", status: "success" });
        setCreating(false);
        await loadTasks();
        return newTask as Task;
      } catch (error) {
        // Rollback optimistic update
        setTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== optimisticTask.id));
        setAllTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== optimisticTask.id));
        console.error("Error creating task:", error);
        toast({ title: "Failed to create task", status: "error" });
        setCreating(false);
        return null;
      }
    },
    [toast, loadTasks]
  );

  const updateTask = useCallback(
    async (taskId: string, input: UpdateTaskInput, assignees?: string[]): Promise<boolean> => {
      setUpdating(true);

      // Optimistic update
      const updateFields = (task: Task): Task => ({
        ...task,
        ...input,
        description: input.description !== undefined ? input.description : task.description,
        due_date: input.due_date !== undefined ? input.due_date : task.due_date,
        recurrence_rule: input.recurrence_rule !== undefined ? input.recurrence_rule : task.recurrence_rule,
      });

      setTasks((prev: Task[]) => prev.map((t: Task) => (t.id === taskId ? updateFields(t) : t)));
      setAllTasks((prev: Task[]) => prev.map((t: Task) => (t.id === taskId ? updateFields(t) : t)));
      setMyTasks((prev: Task[]) => prev.map((t: Task) => (t.id === taskId ? updateFields(t) : t)));

      try {
        const { error } = await supabase.from("tasks").update(input).eq("id", taskId);

        if (error) {
          await loadTasks(); // Rollback by reloading
          toast({ title: error.message, status: "error" });
          setUpdating(false);
          return false;
        }

        // Handle assignments if provided
        if (assignees !== undefined) {
          await supabase.from("task_assignments").delete().eq("task_id", taskId);

          if (assignees.length > 0) {
            const task = tasks.find((t) => t.id === taskId);
            if (task) {
              const assignments = assignees.map((user_id) => ({
                task_id: taskId,
                user_id,
                assigned_by: task.created_by,
              }));

              const { error: assignError } = await supabase.from("task_assignments").insert(assignments);
              if (assignError) {
                toast({ title: assignError.message, status: "error" });
              }
            }
          }
        }

        toast({ title: "Task updated", status: "success" });
        setUpdating(false);
        await loadTasks();
        return true;
      } catch (error) {
        await loadTasks(); // Rollback by reloading
        console.error("Error updating task:", error);
        toast({ title: "Failed to update task", status: "error" });
        setUpdating(false);
        return false;
      }
    },
    [toast, loadTasks, tasks]
  );

  const deleteTask = useCallback(
    async (taskId: string): Promise<boolean> => {
      setDeleting(true);

      // Optimistic update
      const taskToDelete = tasks.find((t: Task) => t.id === taskId);
      setTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== taskId));
      setAllTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== taskId));
      setMyTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== taskId));

      try {
        const { error } = await supabase.from("tasks").delete().eq("id", taskId);

        if (error) {
          // Rollback optimistic update
          if (taskToDelete) {
            setTasks((prev) => [...prev, taskToDelete]);
            setAllTasks((prev) => [...prev, taskToDelete]);
          }
          toast({ title: error.message, status: "error" });
          setDeleting(false);
          return false;
        }

        toast({ title: "Task deleted", status: "success" });
        setDeleting(false);
        await loadTasks();
        return true;
      } catch (error) {
        // Rollback optimistic update
        if (taskToDelete) {
          setTasks((prev) => [...prev, taskToDelete]);
          setAllTasks((prev) => [...prev, taskToDelete]);
        }
        console.error("Error deleting task:", error);
        toast({ title: "Failed to delete task", status: "error" });
        setDeleting(false);
        return false;
      }
    },
    [toast, loadTasks, tasks]
  );

  const markComplete = useCallback(
    async (taskId: string): Promise<boolean> => {
      setMarkingComplete(true);

      // Optimistic update
      const now = new Date().toISOString();
      setTasks((prev: Task[]) =>
        prev.map((t: Task) => (t.id === taskId ? { ...t, status: "completed" as const, completed_at: now } : t))
      );
      setAllTasks((prev: Task[]) =>
        prev.map((t: Task) => (t.id === taskId ? { ...t, status: "completed" as const, completed_at: now } : t))
      );
      setMyTasks((prev: Task[]) =>
        prev.map((t: Task) => (t.id === taskId ? { ...t, status: "completed" as const, completed_at: now } : t))
      );

      try {
        const { error } = await supabase
          .from("tasks")
          .update({ status: "completed", completed_at: now })
          .eq("id", taskId);

        if (error) {
          await loadTasks(); // Rollback by reloading
          toast({ title: error.message, status: "error" });
          setMarkingComplete(false);
          return false;
        }

        toast({ title: "Task completed", status: "success" });
        setMarkingComplete(false);
        await loadTasks();
        return true;
      } catch (error) {
        await loadTasks(); // Rollback by reloading
        console.error("Error marking task complete:", error);
        toast({ title: "Failed to complete task", status: "error" });
        setMarkingComplete(false);
        return false;
      }
    },
    [toast, loadTasks]
  );

  const refreshTasks = useCallback(async () => {
    await loadTasks();
  }, [loadTasks]);

  return {
    tasks,
    allTasks,
    myTasks,
    loading,
    creating,
    updating,
    deleting,
    markingComplete,
    createTask,
    updateTask,
    deleteTask,
    markComplete,
    refreshTasks,
  };
};
