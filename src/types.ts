export type Role = "admin" | "member";
export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "pending" | "completed";
export type ActivityType = "task_created" | "task_assigned" | "task_completed";

export interface Family {
  id: string;
  name: string;
  invite_code: string;
  created_at: string;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  user_id: string;
  role: Role;
}

export interface Task {
  id: string;
  family_id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  due_date: string | null;
  is_recurring: boolean;
  recurrence_rule: string | null;
  status: TaskStatus;
  created_by: string;
  completed_at: string | null;
}

export interface TaskAssignment {
  id: string;
  task_id: string;
  user_id: string;
}

export interface ActivityLog {
  id: string;
  family_id: string;
  actor_id: string | null;
  event_type: ActivityType;
  task_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}