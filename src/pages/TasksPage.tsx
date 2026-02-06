import {
  Box,
  Button,
  Card,
  CardBody,
  Heading,
  HStack,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Select,
  Stack,
  Text,
  useDisclosure,
  useToast,
  Badge,
} from "@chakra-ui/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "../components/AppShell";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { LoadingScreen } from "../components/LoadingScreen";
import { TaskCard } from "../components/TaskCard";
import { TaskForm } from "../components/TaskForm";
import type { TaskFormValues } from "../components/TaskForm";
import { useFamily } from "../hooks/useFamily";
import { useSession } from "../hooks/useSession";
import { useRealtimeTasks } from "../hooks/useRealtimeTasks";
import { useOptimisticTasks } from "../hooks/useOptimisticTasks";
import { supabase } from "../lib/supabaseClient";
import type { Task } from "../types";

export const TasksPage = () => {
  const toast = useToast();
  const { user } = useSession();
  const { family, role, loading } = useFamily();
  const [members, setMembers] = useState<{ user_id: string; role: string }[]>([]);
  const [filter, setFilter] = useState<"mine" | "all">("mine");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);
  const { isOpen, onOpen, onClose} = useDisclosure();
  const {
    isOpen: isDeleteDialogOpen,
    onOpen: onDeleteDialogOpen,
    onClose: onDeleteDialogClose,
  } = useDisclosure();

  // Real-time hooks for all tasks and my tasks
  const {
    tasks: allTasks,
    loading: allTasksLoading,
    error: allTasksError,
  } = useRealtimeTasks({
    familyId: family?.id ?? null,
  });

  const {
    tasks: myTasks,
    loading: myTasksLoading,
    error: myTasksError,
  } = useRealtimeTasks({
    familyId: family?.id ?? null,
    userId: user?.id ?? null,
    myTasksOnly: true,
  });

  // Optimistic updates hook
  const { markCompleteOptimistic, deleteTaskOptimistic } = useOptimisticTasks();

  const loadMembers = useCallback(async () => {
    if (!family) return;
    const { data, error } = await supabase
      .from("family_members")
      .select("user_id, role")
      .eq("family_id", family.id);
    if (error) {
      toast({ title: error.message, status: "error" });
      return;
    }
    setMembers(data ?? []);
  }, [family, toast]);

  const openEdit = async (task: Task) => {
    setSelectedTask(task);
    if (!task || !family) return;
    const { data } = await supabase
      .from("task_assignments")
      .select("user_id")
      .eq("task_id", task.id);
    setSelectedAssignees((data ?? []).map((row) => row.user_id));
    onOpen();
  };

  useEffect(() => {
    if (!family) return;
    loadMembers();
  }, [family, loadMembers]);

  // Show error toasts for real-time subscriptions
  useEffect(() => {
    if (allTasksError) {
      toast({ title: "Error loading all tasks", description: allTasksError, status: "error" });
    }
  }, [allTasksError, toast]);

  useEffect(() => {
    if (myTasksError) {
      toast({ title: "Error loading my tasks", description: myTasksError, status: "error" });
    }
  }, [myTasksError, toast]);

  const tasks = useMemo(() => (filter === "mine" ? myTasks : allTasks), [filter, myTasks, allTasks]);

  const markComplete = async (taskId: string) => {
    setCompletingTaskId(taskId);
    try {
      // Using optimistic updates - UI updates immediately, errors trigger rollback
      await markCompleteOptimistic(taskId);
    } finally {
      setCompletingTaskId(null);
    }
  };

  const saveTask = async (values: TaskFormValues) => {
    if (!family || !user) return;
    setSaving(true);

    if (selectedTask) {
      const { error } = await supabase
        .from("tasks")
        .update({
          title: values.title,
          description: values.description || null,
          priority: values.priority,
          due_date: values.due_date || null,
          is_recurring: values.is_recurring,
          recurrence_rule: values.recurrence_rule || null,
        })
        .eq("id", selectedTask.id);

      if (error) {
        setSaving(false);
        toast({ title: error.message, status: "error" });
        return;
      }

      await supabase.from("task_assignments").delete().eq("task_id", selectedTask.id);
      if (values.assignees.length > 0) {
        const assignments = values.assignees.map((user_id) => ({
          task_id: selectedTask.id,
          user_id,
          assigned_by: user.id,
        }));
        const { error: assignError } = await supabase.from("task_assignments").insert(assignments);
        if (assignError) {
          toast({ title: assignError.message, status: "error" });
        }
      }
    } else {
      const { data: newTask, error } = await supabase
        .from("tasks")
        .insert({
          family_id: family.id,
          title: values.title,
          description: values.description || null,
          priority: values.priority,
          due_date: values.due_date || null,
          is_recurring: values.is_recurring,
          recurrence_rule: values.recurrence_rule || null,
          created_by: user.id,
        })
        .select()
        .single();

      if (error || !newTask) {
        setSaving(false);
        toast({ title: error?.message ?? "Could not create task", status: "error" });
        return;
      }

      if (values.assignees.length > 0) {
        const assignments = values.assignees.map((user_id) => ({
          task_id: newTask.id,
          user_id,
          assigned_by: user.id,
        }));
        const { error: assignError } = await supabase.from("task_assignments").insert(assignments);
        if (assignError) {
          toast({ title: assignError.message, status: "error" });
        }
      }
    }

    setSaving(false);
    toast({ title: selectedTask ? "Task updated" : "Task created", status: "success" });
    onClose();
    setSelectedTask(null);
    setSelectedAssignees([]);
    // Real-time subscription will automatically update the tasks
  };

  const confirmDelete = (taskId: string) => {
    setTaskToDelete(taskId);
    onDeleteDialogOpen();
  };

  const deleteTask = async () => {
    if (!taskToDelete) return;
    setDeletingTaskId(taskToDelete);
    try {
      // Using optimistic updates - UI updates immediately
      await deleteTaskOptimistic(taskToDelete, () => {
        // Success callback
        onDeleteDialogClose();
        setTaskToDelete(null);
      }, () => {
        // Error callback
        onDeleteDialogClose();
        setTaskToDelete(null);
      });
    } finally {
      setDeletingTaskId(null);
    }
  };

  if (loading) {
    return <LoadingScreen message="Loading tasks..." />;
  }

  if (!family) {
    return <EmptyState title="No family yet" description="Create or join a family to manage tasks." />;
  }

  const isLoadingTasks = filter === "mine" ? myTasksLoading : allTasksLoading;

  return (
    <AppShell familyName={family.name}>
      <Stack spacing={6}>
        <HStack justify="space-between" align="center">
          <HStack>
            <Heading size="md">Tasks</Heading>
            {isLoadingTasks && (
              <Badge colorScheme="blue" fontSize="xs">
                Syncing...
              </Badge>
            )}
          </HStack>
          <Button colorScheme="green" onClick={onOpen}>
            New task
          </Button>
        </HStack>

        <Card borderRadius="24px">
          <CardBody>
            <HStack spacing={3} align="center">
              <Text fontWeight={600}>Filter</Text>
              <Select value={filter} onChange={(event) => setFilter(event.target.value as "mine" | "all")}
                maxW="200px"
              >
                <option value="mine">My tasks</option>
                <option value="all">All tasks</option>
              </Select>
            </HStack>
          </CardBody>
        </Card>

        <Stack spacing={4}>
          {tasks.length === 0 ? (
            <EmptyState
              title="No tasks"
              description="Create a task to get started."
              action={
                <Button colorScheme="green" onClick={onOpen}>
                  Create your first task
                </Button>
              }
            />
          ) : (
            tasks.map((task) => (
              <Box key={task.id}>
                <TaskCard task={task} />
                <HStack spacing={3} mt={3}>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(task)}
                    isDisabled={completingTaskId === task.id || deletingTaskId === task.id}
                  >
                    Edit
                  </Button>
                  {task.status !== "completed" && (
                    <Button
                      size="sm"
                      colorScheme="green"
                      onClick={() => markComplete(task.id)}
                      isLoading={completingTaskId === task.id}
                      isDisabled={deletingTaskId === task.id}
                    >
                      Mark complete
                    </Button>
                  )}
                  {role === "admin" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      colorScheme="red"
                      onClick={() => confirmDelete(task.id)}
                      isLoading={deletingTaskId === task.id}
                      isDisabled={completingTaskId === task.id}
                    >
                      Delete
                    </Button>
                  )}
                </HStack>
              </Box>
            ))
          )}
        </Stack>

        <Modal isOpen={isOpen} onClose={() => {
          onClose();
          setSelectedTask(null);
          setSelectedAssignees([]);
        }} size="xl">
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>{selectedTask ? "Edit task" : "New task"}</ModalHeader>
            <ModalCloseButton />
            <ModalBody pb={6}>
              <TaskForm
                members={members}
                initialTask={selectedTask}
                initialAssignees={selectedAssignees}
                onSave={saveTask}
                onCancel={() => {
                  onClose();
                  setSelectedTask(null);
                  setSelectedAssignees([]);
                }}
                isSubmitting={saving}
              />
            </ModalBody>
          </ModalContent>
        </Modal>

        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          onClose={() => {
            onDeleteDialogClose();
            setTaskToDelete(null);
          }}
          onConfirm={deleteTask}
          title="Delete Task"
          message="Are you sure you want to delete this task? This action cannot be undone."
          confirmText="Delete"
          cancelText="Cancel"
          isDestructive={true}
          isLoading={deletingTaskId !== null}
        />
      </Stack>
    </AppShell>
  );
};