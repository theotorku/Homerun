import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormHelperText,
  FormLabel,
  HStack,
  Input,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  VStack,
} from "@chakra-ui/react";
import { useMemo, useState } from "react";
import type { Task, TaskPriority } from "../types";
import {
  INPUT_LIMITS,
  sanitizeTaskTitle,
  sanitizeTaskDescription,
  sanitizeRecurrenceRule,
  getRemainingChars,
  isApproachingLimit,
} from "../utils/sanitize";

export interface MemberOption {
  user_id: string;
  role: string;
}

export interface TaskFormValues {
  title: string;
  description: string;
  priority: TaskPriority;
  due_date: string;
  is_recurring: boolean;
  recurrence_rule: string;
  assignees: string[];
}

interface TaskFormProps {
  members: MemberOption[];
  initialTask?: Task | null;
  initialAssignees?: string[];
  onSave: (values: TaskFormValues) => Promise<void>;
  onCancel?: () => void;
  isSubmitting?: boolean;
}

export const TaskForm = ({
  members,
  initialTask,
  initialAssignees,
  onSave,
  onCancel,
  isSubmitting,
}: TaskFormProps) => {
  const initialValues = useMemo<TaskFormValues>(
    () => ({
      title: initialTask?.title ?? "",
      description: initialTask?.description ?? "",
      priority: initialTask?.priority ?? "medium",
      due_date: initialTask?.due_date ?? "",
      is_recurring: initialTask?.is_recurring ?? false,
      recurrence_rule: initialTask?.recurrence_rule ?? "",
      assignees: initialAssignees ?? [],
    }),
    [initialTask, initialAssignees]
  );

  const [values, setValues] = useState<TaskFormValues>(initialValues);

  const update = (field: keyof TaskFormValues, value: TaskFormValues[typeof field]) => {
    let sanitizedValue = value;

    // Apply sanitization based on field type
    if (field === "title" && typeof value === "string") {
      sanitizedValue = sanitizeTaskTitle(value) as TaskFormValues[typeof field];
    } else if (field === "description" && typeof value === "string") {
      sanitizedValue = sanitizeTaskDescription(value) as TaskFormValues[typeof field];
    } else if (field === "recurrence_rule" && typeof value === "string") {
      sanitizedValue = sanitizeRecurrenceRule(value) as TaskFormValues[typeof field];
    }

    setValues((prev) => ({ ...prev, [field]: sanitizedValue }));
  };

  const toggleAssignee = (userId: string) => {
    setValues((prev) => {
      const exists = prev.assignees.includes(userId);
      return {
        ...prev,
        assignees: exists ? prev.assignees.filter((id) => id !== userId) : [...prev.assignees, userId],
      };
    });
  };

  const canSubmit = values.title.trim().length > 0;

  return (
    <Box as="form" onSubmit={(event: React.FormEvent) => {
      event.preventDefault();
      if (canSubmit) {
        onSave({
          ...values,
          title: values.title.trim(),
          recurrence_rule: values.is_recurring ? values.recurrence_rule.trim() : "",
        });
      }
    }}>
      <Stack spacing={4}>
        <FormControl isRequired>
          <FormLabel>Title</FormLabel>
          <Input
            value={values.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="Walk the dog"
            maxLength={INPUT_LIMITS.TASK_TITLE}
          />
          <FormHelperText fontSize="xs" color={isApproachingLimit(values.title, INPUT_LIMITS.TASK_TITLE) ? "orange.500" : "gray.500"}>
            {getRemainingChars(values.title, INPUT_LIMITS.TASK_TITLE)} characters remaining
          </FormHelperText>
        </FormControl>
        <FormControl>
          <FormLabel>Description</FormLabel>
          <Textarea
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="Add any helpful details"
            maxLength={INPUT_LIMITS.TASK_DESCRIPTION}
            rows={4}
          />
          <FormHelperText fontSize="xs" color={isApproachingLimit(values.description, INPUT_LIMITS.TASK_DESCRIPTION) ? "orange.500" : "gray.500"}>
            {getRemainingChars(values.description, INPUT_LIMITS.TASK_DESCRIPTION)} characters remaining
          </FormHelperText>
        </FormControl>
        <HStack spacing={4}>
          <FormControl>
            <FormLabel>Priority</FormLabel>
            <Select
              value={values.priority}
              onChange={(event) => update("priority", event.target.value as TaskPriority)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </FormControl>
          <FormControl>
            <FormLabel>Due Date</FormLabel>
            <Input
              type="date"
              value={values.due_date}
              onChange={(event) => update("due_date", event.target.value)}
            />
          </FormControl>
        </HStack>
        <FormControl display="flex" alignItems="center">
          <Switch
            isChecked={values.is_recurring}
            onChange={(event) => update("is_recurring", event.target.checked)}
            mr={3}
          />
          <FormLabel mb={0}>Recurring task</FormLabel>
        </FormControl>
        {values.is_recurring ? (
          <FormControl>
            <FormLabel>Recurrence rule</FormLabel>
            <Input
              value={values.recurrence_rule}
              onChange={(event) => update("recurrence_rule", event.target.value)}
              placeholder="daily or weekly:mon,wed,fri"
              maxLength={INPUT_LIMITS.RECURRENCE_RULE}
            />
            <FormHelperText fontSize="xs" color="gray.500">
              Supported: daily, weekly:mon,wed,fri ({getRemainingChars(values.recurrence_rule, INPUT_LIMITS.RECURRENCE_RULE)} chars remaining)
            </FormHelperText>
          </FormControl>
        ) : null}
        <FormControl>
          <FormLabel>Assign to</FormLabel>
          <VStack align="stretch" spacing={2}>
            {members.length === 0 ? (
              <Text fontSize="sm" color="gray.500">
                No family members yet.
              </Text>
            ) : (
              members.map((member) => (
                <Checkbox
                  key={member.user_id}
                  isChecked={values.assignees.includes(member.user_id)}
                  onChange={() => toggleAssignee(member.user_id)}
                >
                  {`Member ${member.user_id.slice(0, 6)}`}
                </Checkbox>
              ))
            )}
          </VStack>
        </FormControl>
        <HStack justify="flex-end">
          {onCancel ? (
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" colorScheme="green" isLoading={isSubmitting} isDisabled={!canSubmit}>
            Save task
          </Button>
        </HStack>
      </Stack>
    </Box>
  );
};