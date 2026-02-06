/**
 * Example Component: Demonstrating Real-time Tasks with Supabase
 *
 * This example shows how to use the useRealtimeTasks and useOptimisticTasks hooks
 * to create a responsive, real-time task management interface.
 *
 * Features demonstrated:
 * 1. Real-time task updates across multiple clients
 * 2. Optimistic UI updates for immediate user feedback
 * 3. Automatic rollback on errors
 * 4. Different filtering options (all tasks, my tasks, status filters)
 */

import {
  Box,
  Button,
  Card,
  CardBody,
  Heading,
  HStack,
  Stack,
  Text,
  Badge,
  useToast,
} from "@chakra-ui/react";
import { useRealtimeTasks } from "../hooks/useRealtimeTasks";
import { useOptimisticTasks } from "../hooks/useOptimisticTasks";
import type { Task } from "../types";

interface RealtimeExampleProps {
  familyId: string;
  userId: string;
}

export const RealtimeExample = ({ familyId, userId }: RealtimeExampleProps) => {
  const toast = useToast();

  // Example 1: Subscribe to all pending tasks for the family
  const {
    tasks: allPendingTasks,
    loading: loadingAll,
    error: errorAll,
    refresh: refreshAll,
  } = useRealtimeTasks({
    familyId,
    statusFilter: "pending",
  });

  // Example 2: Subscribe to only the current user's tasks
  const {
    tasks: myTasks,
    loading: loadingMy,
    error: errorMy,
    refresh: refreshMy,
  } = useRealtimeTasks({
    familyId,
    userId,
    myTasksOnly: true,
  });

  // Example 3: Subscribe to completed tasks
  const {
    tasks: completedTasks,
    loading: loadingCompleted,
    error: errorCompleted,
  } = useRealtimeTasks({
    familyId,
    statusFilter: "completed",
  });

  // Get optimistic update functions
  const {
    markCompleteOptimistic,
    deleteTaskOptimistic,
    updateTaskOptimistic,
    isUpdating,
  } = useOptimisticTasks();

  // Example: Mark task as complete with optimistic update
  const handleMarkComplete = async (taskId: string) => {
    await markCompleteOptimistic(
      taskId,
      (updatedTask) => {
        // This callback is called immediately for optimistic update
        console.log("Task optimistically updated:", updatedTask);
      },
      (error) => {
        // This callback is called if the update fails (for rollback)
        console.error("Failed to complete task:", error);
      }
    );
  };

  // Example: Delete task with optimistic update
  const handleDelete = async (taskId: string) => {
    await deleteTaskOptimistic(
      taskId,
      () => {
        console.log("Task optimistically deleted");
      },
      (error) => {
        console.error("Failed to delete task:", error);
      }
    );
  };

  // Example: Update task with optimistic update
  const handleUpdatePriority = async (taskId: string) => {
    await updateTaskOptimistic(
      taskId,
      { priority: "high" },
      (updatedTask) => {
        console.log("Task priority optimistically updated:", updatedTask);
      },
      (error) => {
        console.error("Failed to update task priority:", error);
      }
    );
  };

  // Show errors if any
  if (errorAll || errorMy || errorCompleted) {
    toast({
      title: "Real-time Error",
      description: errorAll || errorMy || errorCompleted,
      status: "error",
      duration: 5000,
    });
  }

  return (
    <Stack spacing={6} p={6}>
      <Heading size="lg">Real-time Tasks Example</Heading>

      {/* Section 1: All Pending Tasks */}
      <Card>
        <CardBody>
          <HStack justify="space-between" mb={4}>
            <HStack>
              <Heading size="md">All Pending Tasks</Heading>
              {loadingAll && (
                <Badge colorScheme="blue" fontSize="xs">
                  Syncing...
                </Badge>
              )}
            </HStack>
            <Button size="sm" onClick={refreshAll} isDisabled={loadingAll}>
              Refresh
            </Button>
          </HStack>

          <Stack spacing={3}>
            {allPendingTasks.length === 0 ? (
              <Text color="gray.500">No pending tasks</Text>
            ) : (
              allPendingTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onComplete={handleMarkComplete}
                  onDelete={handleDelete}
                  onUpdatePriority={handleUpdatePriority}
                  isUpdating={isUpdating}
                />
              ))
            )}
          </Stack>
        </CardBody>
      </Card>

      {/* Section 2: My Tasks */}
      <Card>
        <CardBody>
          <HStack justify="space-between" mb={4}>
            <HStack>
              <Heading size="md">My Tasks</Heading>
              {loadingMy && (
                <Badge colorScheme="blue" fontSize="xs">
                  Syncing...
                </Badge>
              )}
            </HStack>
            <Button size="sm" onClick={refreshMy} isDisabled={loadingMy}>
              Refresh
            </Button>
          </HStack>

          <Stack spacing={3}>
            {myTasks.length === 0 ? (
              <Text color="gray.500">You have no tasks assigned</Text>
            ) : (
              myTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onComplete={handleMarkComplete}
                  onDelete={handleDelete}
                  onUpdatePriority={handleUpdatePriority}
                  isUpdating={isUpdating}
                />
              ))
            )}
          </Stack>
        </CardBody>
      </Card>

      {/* Section 3: Completed Tasks */}
      <Card>
        <CardBody>
          <HStack mb={4}>
            <Heading size="md">Completed Tasks</Heading>
            {loadingCompleted && (
              <Badge colorScheme="green" fontSize="xs">
                Syncing...
              </Badge>
            )}
          </HStack>

          <Stack spacing={3}>
            {completedTasks.length === 0 ? (
              <Text color="gray.500">No completed tasks yet</Text>
            ) : (
              completedTasks.map((task) => (
                <Box key={task.id} p={3} bg="gray.50" borderRadius="md">
                  <Text fontWeight="600" textDecoration="line-through">
                    {task.title}
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    Completed: {new Date(task.completed_at ?? "").toLocaleDateString()}
                  </Text>
                </Box>
              ))
            )}
          </Stack>
        </CardBody>
      </Card>

      {/* Info Section */}
      <Card bg="blue.50">
        <CardBody>
          <Heading size="sm" mb={2}>
            How Real-time Updates Work
          </Heading>
          <Stack spacing={2} fontSize="sm">
            <Text>
              <strong>Real-time Subscriptions:</strong> The useRealtimeTasks hook automatically
              subscribes to Supabase real-time updates. When any task is created, updated, or
              deleted by any user, all connected clients will receive the update instantly.
            </Text>
            <Text>
              <strong>Optimistic Updates:</strong> When you perform an action (like marking a task
              complete), the UI updates immediately before the server responds. If the server
              request fails, the UI automatically rolls back to the previous state.
            </Text>
            <Text>
              <strong>Automatic Cleanup:</strong> When this component unmounts, all subscriptions
              are automatically cleaned up to prevent memory leaks.
            </Text>
            <Text>
              <strong>Try it out:</strong> Open this page in multiple browser windows and perform
              actions in one window - you'll see the changes reflected instantly in all windows!
            </Text>
          </Stack>
        </CardBody>
      </Card>
    </Stack>
  );
};

// Helper component to display a task with action buttons
interface TaskItemProps {
  task: Task;
  onComplete: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onUpdatePriority: (taskId: string) => void;
  isUpdating: boolean;
}

const TaskItem = ({
  task,
  onComplete,
  onDelete,
  onUpdatePriority,
  isUpdating,
}: TaskItemProps) => {
  const priorityColors = {
    low: "green",
    medium: "yellow",
    high: "red",
  };

  return (
    <Box p={4} borderWidth="1px" borderRadius="md">
      <HStack justify="space-between" mb={2}>
        <HStack>
          <Text fontWeight="600">{task.title}</Text>
          <Badge colorScheme={priorityColors[task.priority]}>
            {task.priority}
          </Badge>
        </HStack>
      </HStack>

      {task.description && (
        <Text fontSize="sm" color="gray.600" mb={2}>
          {task.description}
        </Text>
      )}

      {task.due_date && (
        <Text fontSize="xs" color="gray.500" mb={2}>
          Due: {new Date(task.due_date).toLocaleDateString()}
        </Text>
      )}

      <HStack spacing={2}>
        {task.status === "pending" && (
          <>
            <Button
              size="xs"
              colorScheme="green"
              onClick={() => onComplete(task.id)}
              isLoading={isUpdating}
            >
              Complete
            </Button>
            <Button
              size="xs"
              colorScheme="orange"
              variant="outline"
              onClick={() => onUpdatePriority(task.id)}
              isDisabled={isUpdating}
            >
              Set High Priority
            </Button>
          </>
        )}
        <Button
          size="xs"
          colorScheme="red"
          variant="ghost"
          onClick={() => onDelete(task.id)}
          isDisabled={isUpdating}
        >
          Delete
        </Button>
      </HStack>
    </Box>
  );
};
