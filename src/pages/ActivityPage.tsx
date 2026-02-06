import {
  Box,
  Card,
  CardBody,
  Heading,
  Stack,
  Text,
  Tag,
  HStack,
  useToast,
} from "@chakra-ui/react";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "../components/AppShell";
import { EmptyState } from "../components/EmptyState";
import { LoadingScreen } from "../components/LoadingScreen";
import { useFamily } from "../hooks/useFamily";
import { supabase } from "../lib/supabaseClient";
import type { ActivityLog } from "../types";

const eventLabel = (event: string) => {
  if (event === "task_created") return "Task created";
  if (event === "task_assigned") return "Task assigned";
  if (event === "task_completed") return "Task completed";
  return event;
};

export const ActivityPage = () => {
  const toast = useToast();
  const { family, loading } = useFamily();
  const [activity, setActivity] = useState<ActivityLog[]>([]);

  const loadActivity = useCallback(async () => {
    if (!family) return;
    const { data, error } = await supabase
      .from("activity_log")
      .select("*")
      .eq("family_id", family.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      toast({ title: error.message, status: "error" });
      return;
    }

    setActivity((data as ActivityLog[]) ?? []);
  }, [family, toast]);

  useEffect(() => {
    if (!family) return;
    loadActivity();
  }, [family, loadActivity]);

  if (loading) {
    return <LoadingScreen message="Loading activity..." />;
  }

  if (!family) {
    return <EmptyState title="No family" description="Create or join a family to view activity." />;
  }

  return (
    <AppShell familyName={family.name}>
      <Stack spacing={6}>
        <Heading size="md">Activity feed</Heading>
        {activity.length === 0 ? (
          <EmptyState title="No activity yet" description="Family activity will show up here." />
        ) : (
          <Stack spacing={4}>
            {activity.map((entry) => (
              <Card key={entry.id} borderRadius="24px">
                <CardBody>
                  <HStack justify="space-between" align="start">
                    <Box>
                      <Text fontWeight={600}>{eventLabel(entry.event_type)}</Text>
                      <Text fontSize="sm" color="gray.500">
                        {new Date(entry.created_at).toLocaleString()}
                      </Text>
                    </Box>
                    <Tag bg="brand.100" color="brand.700">
                      {entry.event_type.replace("task_", "")}
                    </Tag>
                  </HStack>
                </CardBody>
              </Card>
            ))}
          </Stack>
        )}
      </Stack>
    </AppShell>
  );
};