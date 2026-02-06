# Real-time Features Documentation

This document describes the real-time features implemented in the Homerun family task management application.

## Overview

The application now includes real-time task synchronization using Supabase's real-time subscriptions and optimistic UI updates for immediate user feedback.

## Features Implemented

### 1. Real-time Task Subscriptions (`useRealtimeTasks`)

**Location:** `src/hooks/useRealtimeTasks.ts`

A custom React hook that provides real-time task updates across all connected clients.

#### Features:
- Automatic subscription to Supabase real-time database changes
- Filter tasks by family, user, and status
- Support for "my tasks" filtering (tasks assigned to a specific user)
- Automatic cleanup on component unmount
- Error handling and loading states
- Manual refresh capability

#### Usage:

```typescript
import { useRealtimeTasks } from "../hooks/useRealtimeTasks";

// Get all tasks for a family
const { tasks, loading, error, refresh } = useRealtimeTasks({
  familyId: "family-uuid",
});

// Get only pending tasks
const { tasks: pendingTasks } = useRealtimeTasks({
  familyId: "family-uuid",
  statusFilter: "pending",
});

// Get only tasks assigned to current user
const { tasks: myTasks } = useRealtimeTasks({
  familyId: "family-uuid",
  userId: "user-uuid",
  myTasksOnly: true,
});
```

#### Parameters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `familyId` | `string \| null` | Required. The family ID to filter tasks |
| `userId` | `string \| null` | Optional. User ID for filtering assigned tasks |
| `statusFilter` | `"pending" \| "completed" \| null` | Optional. Filter by task status |
| `myTasksOnly` | `boolean` | Optional. Only show tasks assigned to userId |

#### Return Value:

```typescript
{
  tasks: Task[];           // Array of tasks
  loading: boolean;        // Initial loading state
  error: string | null;    // Error message if subscription fails
  refresh: () => Promise<void>; // Manual refresh function
}
```

### 2. Optimistic UI Updates (`useOptimisticTasks`)

**Location:** `src/hooks/useOptimisticTasks.ts`

A custom React hook that provides optimistic updates for task operations with automatic rollback on errors.

#### Features:
- Immediate UI feedback before server response
- Automatic rollback on API errors
- Toast notifications for success and failure
- Support for complete, delete, and update operations
- Loading state management

#### Usage:

```typescript
import { useOptimisticTasks } from "../hooks/useOptimisticTasks";

const {
  markCompleteOptimistic,
  deleteTaskOptimistic,
  updateTaskOptimistic,
  isUpdating
} = useOptimisticTasks();

// Mark task as complete
await markCompleteOptimistic(
  taskId,
  (updatedTask) => {
    // Optional: Success callback for immediate UI update
    console.log("Task completed:", updatedTask);
  },
  (error) => {
    // Optional: Error callback for rollback handling
    console.error("Failed:", error);
  }
);

// Delete task
await deleteTaskOptimistic(taskId);

// Update task with custom fields
await updateTaskOptimistic(taskId, {
  priority: "high",
  description: "Updated description"
});
```

#### Methods:

**`markCompleteOptimistic(taskId, onSuccess?, onError?)`**
- Marks a task as completed
- Updates status to "completed" and sets completed_at timestamp
- Automatically rolls back if the API call fails

**`deleteTaskOptimistic(taskId, onSuccess?, onError?)`**
- Deletes a task
- Removes task from UI immediately
- Rolls back on error

**`updateTaskOptimistic(taskId, updates, onSuccess?, onError?)`**
- Updates task with custom fields
- Applies changes immediately to UI
- Rolls back on error

**`isUpdating`**
- Boolean flag indicating if an update operation is in progress
- Use this to disable buttons during updates

## Implementation in Pages

### TasksPage.tsx

The Tasks page now uses both hooks for a complete real-time experience:

**Key Changes:**
1. Replaced manual `loadTasks()` with `useRealtimeTasks` hook
2. Separate subscriptions for "all tasks" and "my tasks"
3. Optimistic updates for mark complete and delete operations
4. Real-time sync indicator badge
5. Removed manual refresh calls after mutations

**Before:**
```typescript
const [tasks, setTasks] = useState<Task[]>([]);

const loadTasks = async () => {
  const { data } = await supabase.from("tasks").select("*");
  setTasks(data);
};

const markComplete = async (taskId: string) => {
  await supabase.from("tasks").update({ status: "completed" }).eq("id", taskId);
  loadTasks(); // Manual refresh
};
```

**After:**
```typescript
// Real-time subscription automatically updates
const { tasks: allTasks } = useRealtimeTasks({ familyId });
const { tasks: myTasks } = useRealtimeTasks({
  familyId,
  userId,
  myTasksOnly: true
});

// Optimistic update with automatic rollback
const { markCompleteOptimistic } = useOptimisticTasks();

const markComplete = async (taskId: string) => {
  await markCompleteOptimistic(taskId); // No manual refresh needed
};
```

### DashboardPage.tsx

The Dashboard page uses real-time subscriptions for pending tasks:

**Key Changes:**
1. Replaced manual `loadTasks()` with `useRealtimeTasks`
2. Filter for pending tasks only
3. Automatic updates when tasks are created or completed
4. Real-time sync indicator
5. Removed manual refresh button (no longer needed)

## How Real-time Updates Work

### Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Client A  │         │   Supabase   │         │   Client B  │
│             │         │   Database   │         │             │
└──────┬──────┘         └──────┬───────┘         └──────┬──────┘
       │                       │                        │
       │  1. Create Task       │                        │
       ├──────────────────────>│                        │
       │                       │                        │
       │  2. Optimistic Update │                        │
       │     (UI updates)      │                        │
       │                       │                        │
       │                       │  3. Real-time Event    │
       │                       ├───────────────────────>│
       │                       │                        │
       │                       │  4. UI Auto-updates    │
       │                       │     (in Client B)      │
       │                       │                        │
```

### Event Flow

1. **User Action**: User performs an action (e.g., mark task complete)
2. **Optimistic Update**: UI immediately updates without waiting for server
3. **API Call**: Request sent to Supabase
4. **Real-time Broadcast**: Supabase broadcasts change to all subscribed clients
5. **Auto-sync**: All connected clients receive and apply the update
6. **Error Handling**: If API fails, optimistic update is rolled back

### Database Events Handled

The real-time subscription listens to three PostgreSQL events:

- **INSERT**: New task created → Added to task list
- **UPDATE**: Task modified → Updated in task list
- **DELETE**: Task removed → Removed from task list

## Testing Real-time Features

### Manual Testing

1. **Open two browser windows** with the same family logged in
2. **Create a task** in Window A
   - Task should appear immediately in Window A (optimistic update)
   - Task should appear in Window B within ~100ms (real-time sync)
3. **Mark task complete** in Window B
   - Status updates immediately in Window B
   - Status updates in Window A automatically
4. **Delete a task** in Window A
   - Task disappears immediately in Window A
   - Task disappears in Window B automatically

### Testing Optimistic Rollback

1. **Disconnect from internet** (or disable Supabase connection)
2. **Try to complete a task**
   - Task marks complete immediately (optimistic update)
   - Error toast appears after timeout
   - Task reverts to pending state (rollback)

## Performance Considerations

### Subscription Management

- Each `useRealtimeTasks` hook creates one WebSocket connection
- Connections are automatically cleaned up when components unmount
- Multiple subscriptions with different filters can coexist

### Optimistic Update Strategy

- Only the original state is fetched before updates
- Updates are applied immediately to reduce perceived latency
- Rollback uses the fetched original state
- Real-time subscription eventually synchronizes final state

### Best Practices

1. **Use specific filters** to reduce data transfer
   ```typescript
   // Good: Filtered subscription
   useRealtimeTasks({ familyId, statusFilter: "pending" })

   // Avoid: Subscribing to all tasks when only need pending
   useRealtimeTasks({ familyId })
   ```

2. **Don't create redundant subscriptions**
   ```typescript
   // Good: One subscription at parent level
   const { tasks } = useRealtimeTasks({ familyId });

   // Bad: Subscription in each child component
   tasks.map(task => <TaskItem taskId={task.id} />)
   // Each TaskItem creates its own subscription
   ```

3. **Handle loading states**
   ```typescript
   const { tasks, loading } = useRealtimeTasks({ familyId });

   if (loading) return <LoadingSpinner />;
   return <TaskList tasks={tasks} />;
   ```

## Troubleshooting

### Real-time updates not working

1. **Check Supabase configuration**
   - Ensure `VITE_SUPABASE_URL` is set correctly
   - Ensure `VITE_SUPABASE_ANON_KEY` has correct permissions

2. **Verify Real-time is enabled in Supabase**
   - Go to Supabase Dashboard → Database → Replication
   - Enable real-time for the `tasks` table

3. **Check browser console for errors**
   - Look for "Subscription status" logs
   - Check for "CHANNEL_ERROR" messages

### Optimistic updates not rolling back

1. **Check error handling**
   - Verify toast notifications are appearing
   - Check browser console for error logs

2. **Verify original state fetch**
   - The hook fetches original state before updates
   - If fetch fails, rollback won't work properly

### Performance issues

1. **Too many subscriptions**
   - Audit components using `useRealtimeTasks`
   - Consolidate subscriptions at higher component levels

2. **Large task lists**
   - Implement pagination or virtual scrolling
   - Use more specific filters to reduce data

## Future Enhancements

Potential improvements for the real-time system:

1. **Conflict Resolution**: Handle concurrent edits from multiple users
2. **Offline Support**: Queue mutations when offline, sync when online
3. **Presence Indicators**: Show which users are currently viewing tasks
4. **Collaborative Editing**: Real-time updates while editing a task
5. **Activity Feed**: Stream of real-time updates showing what's happening
6. **Push Notifications**: Notify users of important task updates

## Related Files

- `src/hooks/useRealtimeTasks.ts` - Real-time subscription hook
- `src/hooks/useOptimisticTasks.ts` - Optimistic updates hook
- `src/pages/TasksPage.tsx` - Tasks page with real-time features
- `src/pages/DashboardPage.tsx` - Dashboard with real-time features
- `src/examples/RealtimeExample.tsx` - Comprehensive example component

## Additional Resources

- [Supabase Real-time Documentation](https://supabase.com/docs/guides/realtime)
- [React Hooks Best Practices](https://react.dev/reference/react)
- [Optimistic UI Patterns](https://web.dev/patterns/web-vitals-patterns/optimistic-ui)
