import {
  Box,
  Button,
  Card,
  CardBody,
  Heading,
  Stack,
  Text,
  HStack,
  Input,
  Badge,
} from "@chakra-ui/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "../components/AppShell";
import { EmptyState } from "../components/EmptyState";
import { LoadingScreen } from "../components/LoadingScreen";
import { TaskCard } from "../components/TaskCard";
import { TaskForm } from "../components/TaskForm";
import type { TaskFormValues } from "../components/TaskForm";
import { useFamily } from "../hooks/useFamily";
import { useSession } from "../hooks/useSession";
import { useErrorHandler } from "../hooks/useErrorHandler";
import { useRealtimeTasks } from "../hooks/useRealtimeTasks";
import { supabase } from "../lib/supabaseClient";
import { todayString } from "../utils/date";

export const DashboardPage = () => {
  const { handleError, showSuccess } = useErrorHandler();
  const { user } = useSession();
  const { family, loading } = useFamily();
  const [members, setMembers] = useState<{ user_id: string; role: string }[]>([]);
  const [saving, setSaving] = useState(false);

  // Real-time tasks subscription for pending tasks only
  const {
    tasks,
    loading: tasksLoading,
    error: tasksError,
  } = useRealtimeTasks({
    familyId: family?.id ?? null,
    statusFilter: "pending",
  });

  const loadMembers = useCallback(async () => {
    if (!family) return;
    const { data, error } = await supabase
      .from("family_members")
      .select("user_id, role")
      .eq("family_id", family.id);
    if (error) {
      handleError(error, { context: "Loading family members" });
      return;
    }
    setMembers(data ?? []);
  }, [family, handleError]);

  useEffect(() => {
    if (!family) return;
    loadMembers();
  }, [family, loadMembers]);

  // Show error toast for real-time subscription errors
  useEffect(() => {
    if (tasksError) {
      handleError(new Error(tasksError), { context: "Real-time tasks subscription" });
    }
  }, [tasksError, handleError]);

  const today = todayString();
  const todaysTasks = useMemo(
    () => tasks.filter((task) => task.due_date === today),
    [tasks, today]
  );
  const overdueTasks = useMemo(
    () => tasks.filter((task) => task.due_date && task.due_date < today),
    [tasks, today]
  );

  const handleCreateTask = async (values: TaskFormValues) => {
    if (!family || !user) return;
    setSaving(true);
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
      handleError(error || new Error("Could not create task"), { context: "Creating task" });
      return;
    }

    if (values.assignees.length > 0) {
      const assignments = values.assignees.map((user_id) => ({
        task_id: newTask.id,
        user_id,
        assigned_by: user.id,
      }));
      const { error: assignmentError } = await supabase.from("task_assignments").insert(assignments);
      if (assignmentError) {
        handleError(assignmentError, { context: "Assigning task members" });
      }
    }

    setSaving(false);
    showSuccess("Task added");
    // Real-time subscription will automatically update the tasks
  };

  if (loading) {
    return <LoadingScreen message="Preparing your dashboard..." />;
  }

  if (!family) {
    return <EmptyState title="No family found" description="Create or join a family to get started." />;
  }

  const inviteLink = `${window.location.origin}/family?code=${family.invite_code}`;

  return (
    <AppShell familyName={family.name}>
      <Stack spacing={8}>
        <Card borderRadius="24px">
          <CardBody>
            <Stack spacing={2}>
              <Heading size="sm">Invite family members</Heading>
              <Text color="gray.600" fontSize="sm">
                Share this link so they can join your family.
              </Text>
              <HStack spacing={2}>
                <Input value={inviteLink} isReadOnly />
                <Button
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(inviteLink).then(() =>
                      showSuccess("Invite link copied")
                    );
                  }}
                >
                  Copy
                </Button>
              </HStack>
            </Stack>
          </CardBody>
        </Card>
        <Box>
          <HStack mb={3}>
            <Heading size="md">
              Today&apos;s tasks
            </Heading>
            {tasksLoading && (
              <Badge colorScheme="blue" fontSize="xs">
                Syncing...
              </Badge>
            )}
          </HStack>
          <Stack spacing={4}>
            {todaysTasks.length === 0 ? (
              <EmptyState title="All clear" description="No tasks due today." />
            ) : (
              todaysTasks.map((task) => <TaskCard key={task.id} task={task} />)
            )}
          </Stack>
        </Box>
        <Box>
          <Heading size="md" mb={3}>
            Overdue tasks
          </Heading>
          <Stack spacing={4}>
            {overdueTasks.length === 0 ? (
              <EmptyState title="Nothing overdue" description="You are on top of it." />
            ) : (
              overdueTasks.map((task) => <TaskCard key={task.id} task={task} />)
            )}
          </Stack>
        </Box>
        <Card borderRadius="24px">
          <CardBody>
            <Heading size="sm" mb={4}>
              Quick add task
            </Heading>
            <TaskForm members={members} onSave={handleCreateTask} isSubmitting={saving} />
          </CardBody>
        </Card>
      </Stack>
    </AppShell>
  );
};