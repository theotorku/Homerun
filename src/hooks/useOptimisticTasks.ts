import { useCallback, useState } from "react";
import { useToast } from "@chakra-ui/react";
import { supabase } from "../lib/supabaseClient";
import type { Task, TaskStatus } from "../types";

// Interface for tracking optimistic updates (for future use)
// interface OptimisticTaskUpdate {
//   taskId: string;
//   updates: Partial<Task>;
// }

interface UseOptimisticTasksReturn {
  markCompleteOptimistic: (
    taskId: string,
    onSuccess?: (task: Task) => void,
    onError?: (error: Error) => void
  ) => Promise<void>;
  deleteTaskOptimistic: (
    taskId: string,
    onSuccess?: () => void,
    onError?: (error: Error) => void
  ) => Promise<void>;
  updateTaskOptimistic: (
    taskId: string,
    updates: Partial<Task>,
    onSuccess?: (task: Task) => void,
    onError?: (error: Error) => void
  ) => Promise<void>;
  isUpdating: boolean;
}

/**
 * Custom hook for optimistic task updates with automatic rollback on error.
 * Provides immediate UI feedback while the actual API call completes in the background.
 *
 * @returns Object containing optimistic update functions and loading state
 */
export const useOptimisticTasks = (): UseOptimisticTasksReturn => {
  const [isUpdating, setIsUpdating] = useState(false);
  const toast = useToast();

  /**
   * Mark a task as complete with optimistic update
   */
  const markCompleteOptimistic = useCallback(
    async (
      taskId: string,
      onSuccess?: (task: Task) => void,
      onError?: (error: Error) => void
    ) => {
      setIsUpdating(true);

      // Store the original state for rollback
      const { data: originalTask, error: fetchError } = await supabase
        .from("tasks")
        .select("*")
        .eq("id", taskId)
        .single();

      if (fetchError || !originalTask) {
        setIsUpdating(false);
        const error = new Error(fetchError?.message ?? "Failed to fetch task");
        toast({
          title: "Error",
          description: error.message,
          status: "error",
          duration: 3000,
        });
        onError?.(error);
        return;
      }

      // Optimistically update in the UI (handled by callback)
      const optimisticUpdate: Task = {
        ...(originalTask as Task),
        status: "completed" as TaskStatus,
        completed_at: new Date().toISOString(),
      };

      // Immediately invoke success callback for optimistic UI update
      onSuccess?.(optimisticUpdate);

      // Show immediate feedback
      toast({
        title: "Task completed",
        status: "success",
        duration: 2000,
      });

      try {
        // Perform the actual update
        const { data: updatedTask, error: updateError } = await supabase
          .from("tasks")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
          })
          .eq("id", taskId)
          .select()
          .single();

        if (updateError) {
          throw updateError;
        }

        // Real-time subscription will handle the update, but we can also confirm here
        console.log("Task successfully completed:", updatedTask);
      } catch (error) {
        // Rollback on error
        console.error("Error completing task:", error);

        // Revert the optimistic update
        onSuccess?.(originalTask as Task);

        const errorMessage = error instanceof Error ? error.message : "Failed to complete task";
        toast({
          title: "Failed to complete task",
          description: errorMessage,
          status: "error",
          duration: 4000,
        });

        onError?.(error instanceof Error ? error : new Error(errorMessage));
      } finally {
        setIsUpdating(false);
      }
    },
    [toast]
  );

  /**
   * Delete a task with optimistic update
   */
  const deleteTaskOptimistic = useCallback(
    async (
      taskId: string,
      onSuccess?: () => void,
      onError?: (error: Error) => void
    ) => {
      setIsUpdating(true);

      // Store the original state for rollback
      const { data: originalTask, error: fetchError } = await supabase
        .from("tasks")
        .select("*")
        .eq("id", taskId)
        .single();

      if (fetchError || !originalTask) {
        setIsUpdating(false);
        const error = new Error(fetchError?.message ?? "Failed to fetch task");
        toast({
          title: "Error",
          description: error.message,
          status: "error",
          duration: 3000,
        });
        onError?.(error);
        return;
      }

      // Optimistically remove from UI
      onSuccess?.();

      toast({
        title: "Task deleted",
        status: "success",
        duration: 2000,
      });

      try {
        // Perform the actual delete
        const { error: deleteError } = await supabase
          .from("tasks")
          .delete()
          .eq("id", taskId);

        if (deleteError) {
          throw deleteError;
        }

        console.log("Task successfully deleted");
      } catch (error) {
        // This is tricky - we can't easily rollback a delete in real-time
        // The real-time subscription should handle re-adding if needed
        console.error("Error deleting task:", error);

        const errorMessage = error instanceof Error ? error.message : "Failed to delete task";
        toast({
          title: "Failed to delete task",
          description: errorMessage,
          status: "error",
          duration: 4000,
        });

        onError?.(error instanceof Error ? error : new Error(errorMessage));
      } finally {
        setIsUpdating(false);
      }
    },
    [toast]
  );

  /**
   * Update a task with optimistic update
   */
  const updateTaskOptimistic = useCallback(
    async (
      taskId: string,
      updates: Partial<Task>,
      onSuccess?: (task: Task) => void,
      onError?: (error: Error) => void
    ) => {
      setIsUpdating(true);

      // Fetch original state for rollback
      const { data: originalTask, error: fetchError } = await supabase
        .from("tasks")
        .select("*")
        .eq("id", taskId)
        .single();

      if (fetchError || !originalTask) {
        setIsUpdating(false);
        const error = new Error(fetchError?.message ?? "Failed to fetch task");
        toast({
          title: "Error",
          description: error.message,
          status: "error",
          duration: 3000,
        });
        onError?.(error);
        return;
      }

      // Optimistically update UI
      const optimisticUpdate: Task = {
        ...(originalTask as Task),
        ...updates,
      };

      onSuccess?.(optimisticUpdate);

      toast({
        title: "Task updated",
        status: "success",
        duration: 2000,
      });

      try {
        // Perform actual update
        const { data: updatedTask, error: updateError } = await supabase
          .from("tasks")
          .update(updates)
          .eq("id", taskId)
          .select()
          .single();

        if (updateError) {
          throw updateError;
        }

        console.log("Task successfully updated:", updatedTask);
      } catch (error) {
        // Rollback on error
        console.error("Error updating task:", error);

        onSuccess?.(originalTask as Task);

        const errorMessage = error instanceof Error ? error.message : "Failed to update task";
        toast({
          title: "Failed to update task",
          description: errorMessage,
          status: "error",
          duration: 4000,
        });

        onError?.(error instanceof Error ? error : new Error(errorMessage));
      } finally {
        setIsUpdating(false);
      }
    },
    [toast]
  );

  return {
    markCompleteOptimistic,
    deleteTaskOptimistic,
    updateTaskOptimistic,
    isUpdating,
  };
};
