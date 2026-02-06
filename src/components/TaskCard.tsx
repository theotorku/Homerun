import { Badge, Box, HStack, Stack, Text } from "@chakra-ui/react";
import type { Task } from "../types";

const priorityColor = (priority: Task["priority"]) => {
  if (priority === "high") return "red.400";
  if (priority === "medium") return "orange.400";
  return "green.400";
};

export const TaskCard = ({ task }: { task: Task }) => {
  return (
    <Box
      borderWidth="1px"
      borderColor="#e3dbcf"
      borderRadius="20px"
      bg="white"
      p={4}
      boxShadow="0 12px 24px rgba(31, 42, 36, 0.08)"
    >
      <Stack spacing={2}>
        <HStack justify="space-between">
          <Text fontSize="lg" fontWeight={700}>
            {task.title}
          </Text>
          <Badge bg={priorityColor(task.priority)} color="white" borderRadius="full" px={2}>
            {task.priority}
          </Badge>
        </HStack>
        {task.description ? <Text color="gray.600">{task.description}</Text> : null}
        <HStack spacing={3} fontSize="sm" color="gray.500">
          <Text>{task.due_date ? `Due ${task.due_date}` : "No due date"}</Text>
          {task.is_recurring ? <Text>Recurring</Text> : null}
        </HStack>
      </Stack>
    </Box>
  );
};