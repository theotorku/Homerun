import { useCallback, useEffect, useState } from "react";
import { useToast } from "@chakra-ui/react";
import { supabase } from "../lib/supabaseClient";
import type { TaskAssignment } from "../types";

interface AssignmentWithUser extends TaskAssignment {
  users?: {
    id: string;
    email?: string;
  };
}

interface UseTaskAssignmentsReturn {
  assignments: TaskAssignment[];
  assignmentsWithUsers: AssignmentWithUser[];
  loading: boolean;
  assigning: boolean;
  unassigning: boolean;
  loadAssignments: (taskId: string) => Promise<void>;
  assignUsers: (taskId: string, userIds: string[], assignedBy: string) => Promise<boolean>;
  unassignUser: (taskId: string, userId: string) => Promise<boolean>;
  updateAssignments: (taskId: string, userIds: string[], assignedBy: string) => Promise<boolean>;
  getAssignedUserIds: (taskId: string) => string[];
}

export const useTaskAssignments = (initialTaskId?: string): UseTaskAssignmentsReturn => {
  const toast = useToast();
  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);
  const [assignmentsWithUsers, setAssignmentsWithUsers] = useState<AssignmentWithUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [unassigning, setUnassigning] = useState(false);

  const loadAssignments = useCallback(
    async (taskId: string): Promise<void> => {
      let mounted = true;
      setLoading(true);

      try {
        const { data, error } = await supabase
          .from("task_assignments")
          .select("*, users(id, email)")
          .eq("task_id", taskId);

        if (!mounted) return;

        if (error) {
          toast({ title: error.message, status: "error" });
          setLoading(false);
          return;
        }

        setAssignments((data as TaskAssignment[]) ?? []);
        setAssignmentsWithUsers((data as AssignmentWithUser[]) ?? []);
        setLoading(false);
      } catch (error) {
        if (!mounted) return;
        console.error("Error loading assignments:", error);
        toast({ title: "Failed to load assignments", status: "error" });
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    let mounted = true;

    if (initialTaskId && mounted) {
      loadAssignments(initialTaskId);
    }

    return () => {
      mounted = false;
    };
  }, [initialTaskId, loadAssignments]);

  const assignUsers = useCallback(
    async (taskId: string, userIds: string[], assignedBy: string): Promise<boolean> => {
      if (userIds.length === 0) return true;

      setAssigning(true);

      try {
        const assignmentData = userIds.map((user_id) => ({
          task_id: taskId,
          user_id,
          assigned_by: assignedBy,
        }));

        const { error } = await supabase.from("task_assignments").insert(assignmentData);

        if (error) {
          toast({ title: error.message, status: "error" });
          setAssigning(false);
          return false;
        }

        toast({ title: "Users assigned successfully", status: "success" });
        setAssigning(false);
        await loadAssignments(taskId);
        return true;
      } catch (error) {
        console.error("Error assigning users:", error);
        toast({ title: "Failed to assign users", status: "error" });
        setAssigning(false);
        return false;
      }
    },
    [toast, loadAssignments]
  );

  const unassignUser = useCallback(
    async (taskId: string, userId: string): Promise<boolean> => {
      setUnassigning(true);

      // Optimistic update
      const previousAssignments = [...assignments];
      setAssignments((prev: TaskAssignment[]) => prev.filter((a: TaskAssignment) => !(a.task_id === taskId && a.user_id === userId)));
      setAssignmentsWithUsers((prev: AssignmentWithUser[]) => prev.filter((a: AssignmentWithUser) => !(a.task_id === taskId && a.user_id === userId)));

      try {
        const { error } = await supabase
          .from("task_assignments")
          .delete()
          .eq("task_id", taskId)
          .eq("user_id", userId);

        if (error) {
          // Rollback optimistic update
          setAssignments(previousAssignments);
          toast({ title: error.message, status: "error" });
          setUnassigning(false);
          return false;
        }

        toast({ title: "User unassigned", status: "success" });
        setUnassigning(false);
        await loadAssignments(taskId);
        return true;
      } catch (error) {
        // Rollback optimistic update
        setAssignments(previousAssignments);
        console.error("Error unassigning user:", error);
        toast({ title: "Failed to unassign user", status: "error" });
        setUnassigning(false);
        return false;
      }
    },
    [toast, loadAssignments, assignments]
  );

  const updateAssignments = useCallback(
    async (taskId: string, userIds: string[], assignedBy: string): Promise<boolean> => {
      setAssigning(true);

      try {
        // First, delete all existing assignments
        const { error: deleteError } = await supabase.from("task_assignments").delete().eq("task_id", taskId);

        if (deleteError) {
          toast({ title: deleteError.message, status: "error" });
          setAssigning(false);
          return false;
        }

        // Then, insert new assignments if any
        if (userIds.length > 0) {
          const assignmentData = userIds.map((user_id) => ({
            task_id: taskId,
            user_id,
            assigned_by: assignedBy,
          }));

          const { error: insertError } = await supabase.from("task_assignments").insert(assignmentData);

          if (insertError) {
            toast({ title: insertError.message, status: "error" });
            setAssigning(false);
            return false;
          }
        }

        toast({ title: "Assignments updated", status: "success" });
        setAssigning(false);
        await loadAssignments(taskId);
        return true;
      } catch (error) {
        console.error("Error updating assignments:", error);
        toast({ title: "Failed to update assignments", status: "error" });
        setAssigning(false);
        return false;
      }
    },
    [toast, loadAssignments]
  );

  const getAssignedUserIds = useCallback(
    (taskId: string): string[] => {
      return assignments.filter((a: TaskAssignment) => a.task_id === taskId).map((a: TaskAssignment) => a.user_id);
    },
    [assignments]
  );

  return {
    assignments,
    assignmentsWithUsers,
    loading,
    assigning,
    unassigning,
    loadAssignments,
    assignUsers,
    unassignUser,
    updateAssignments,
    getAssignedUserIds,
  };
};
