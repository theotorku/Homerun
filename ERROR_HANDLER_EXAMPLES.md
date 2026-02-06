# Error Handler Usage Examples

This document provides practical examples of how to use the centralized error handling system in the Homerun app.

## Basic Usage

### 1. Simple Error Handling

```typescript
import { useErrorHandler } from '../hooks/useErrorHandler';
import { supabase } from '../lib/supabaseClient';

function MyComponent() {
  const { handleError, showSuccess } = useErrorHandler();

  const saveData = async () => {
    const { data, error } = await supabase
      .from('tasks')
      .insert({ title: 'My Task' });

    if (error) {
      handleError(error, { context: 'Saving task' });
      return;
    }

    showSuccess('Task saved successfully');
  };

  return <button onClick={saveData}>Save</button>;
}
```

### 2. Silent Error Handling (Background Operations)

```typescript
import { useErrorHandler } from '../hooks/useErrorHandler';

function BackgroundSync() {
  const { handleErrorSilently } = useErrorHandler();

  const syncData = async () => {
    const { error } = await supabase
      .from('sync_log')
      .insert({ timestamp: new Date() });

    if (error) {
      // Logs the error but doesn't show a toast to the user
      handleErrorSilently(error, 'Background sync');
      return;
    }

    // Continue silently
  };

  useEffect(() => {
    const interval = setInterval(syncData, 60000);
    return () => clearInterval(interval);
  }, []);

  return null;
}
```

## Advanced Usage

### 3. Custom Error Severity

```typescript
const { handleError } = useErrorHandler();

const deleteTask = async (taskId: string) => {
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId);

  if (error) {
    handleError(error, {
      context: 'Deleting task',
      severity: 'warning', // Shows as warning instead of error
    });
    return;
  }
};
```

### 4. Custom Toast Options

```typescript
const { handleError } = useErrorHandler();

const performCriticalOperation = async () => {
  const { error } = await supabase
    .from('important_data')
    .update({ status: 'active' });

  if (error) {
    handleError(error, {
      context: 'Critical operation',
      toastOptions: {
        duration: 10000, // Show for 10 seconds
        position: 'top',
        isClosable: true,
      },
    });
    return;
  }
};
```

### 5. Error with Custom Callback

```typescript
const { handleError } = useErrorHandler();
const navigate = useNavigate();

const loadUserData = async () => {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .single();

  if (error) {
    handleError(error, {
      context: 'Loading user profile',
      onError: (errorInfo) => {
        // Custom logic based on error
        if (errorInfo.code === '42501') {
          // Permission denied - redirect to login
          navigate('/login');
        }
      },
    });
    return;
  }

  setUserData(data);
};
```

### 6. Multiple Operations with Error Handling

```typescript
const { handleError, showSuccess } = useErrorHandler();

const createTaskWithAssignments = async (task: Task, assignees: string[]) => {
  // Create task
  const { data: newTask, error: taskError } = await supabase
    .from('tasks')
    .insert(task)
    .select()
    .single();

  if (taskError) {
    handleError(taskError, { context: 'Creating task' });
    return;
  }

  // Create assignments
  if (assignees.length > 0) {
    const assignments = assignees.map(userId => ({
      task_id: newTask.id,
      user_id: userId,
    }));

    const { error: assignError } = await supabase
      .from('task_assignments')
      .insert(assignments);

    if (assignError) {
      handleError(assignError, { context: 'Assigning task to members' });
      // Task was created but assignments failed
      showInfo('Task created, but some assignments failed');
      return;
    }
  }

  showSuccess('Task created and assigned successfully');
};
```

## Real-World Scenarios

### 7. Form Submission with Validation

```typescript
import { useForm } from 'react-hook-form';
import { useErrorHandler } from '../hooks/useErrorHandler';

function TaskForm() {
  const { handleError, showSuccess } = useErrorHandler();
  const { register, handleSubmit } = useForm();

  const onSubmit = async (values: any) => {
    // Client-side validation
    if (!values.title || values.title.trim().length === 0) {
      handleError(new Error('Title is required'), {
        context: 'Validating task',
        severity: 'warning',
      });
      return;
    }

    // Submit to database
    const { error } = await supabase
      .from('tasks')
      .insert(values);

    if (error) {
      handleError(error, { context: 'Creating task' });
      return;
    }

    showSuccess('Task created successfully');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('title')} placeholder="Task title" />
      <button type="submit">Create Task</button>
    </form>
  );
}
```

### 8. Loading Data with Retry Logic

```typescript
const { handleError } = useErrorHandler();
const [retryCount, setRetryCount] = useState(0);

const loadData = async () => {
  const { data, error } = await supabase
    .from('tasks')
    .select('*');

  if (error) {
    if (retryCount < 3) {
      handleError(error, {
        context: `Loading tasks (attempt ${retryCount + 1}/3)`,
        severity: 'warning',
        onError: () => {
          // Retry after 2 seconds
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
          }, 2000);
        },
      });
      return;
    }

    handleError(error, {
      context: 'Loading tasks (all retries failed)',
      severity: 'error',
    });
    return;
  }

  setRetryCount(0);
  setTasks(data);
};
```

### 9. Batch Operations with Error Collection

```typescript
const { handleError, showSuccess, showInfo } = useErrorHandler();

const deleteTasks = async (taskIds: string[]) => {
  const errors: Array<{ id: string; error: any }> = [];
  let successCount = 0;

  for (const taskId of taskIds) {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);

    if (error) {
      errors.push({ id: taskId, error });
    } else {
      successCount++;
    }
  }

  if (errors.length === 0) {
    showSuccess(`Deleted ${successCount} tasks successfully`);
  } else if (successCount > 0) {
    showInfo(`Deleted ${successCount} tasks, ${errors.length} failed`);
    // Log detailed errors
    errors.forEach(({ id, error }) => {
      handleErrorSilently(error, `Deleting task ${id}`);
    });
  } else {
    handleError(errors[0].error, { context: 'Deleting tasks' });
  }
};
```

### 10. Optimistic Updates with Rollback

```typescript
const { handleError, showSuccess } = useErrorHandler();

const toggleTaskComplete = async (task: Task) => {
  // Optimistic update
  const updatedTask = { ...task, status: 'completed' };
  setTasks(prev => prev.map(t => t.id === task.id ? updatedTask : t));

  const { error } = await supabase
    .from('tasks')
    .update({ status: 'completed' })
    .eq('id', task.id);

  if (error) {
    // Rollback on error
    setTasks(prev => prev.map(t => t.id === task.id ? task : t));

    handleError(error, {
      context: 'Marking task as complete',
      onError: (errorInfo) => {
        console.log('Optimistic update rolled back', errorInfo);
      },
    });
    return;
  }

  showSuccess('Task completed');
};
```

## Testing Error Scenarios

### 11. Testing Error Handler in Development

```typescript
const { handleError } = useErrorHandler();

// Test different error codes
const testErrors = () => {
  // Test unique constraint violation
  handleError(
    { code: '23505', message: 'duplicate key value violates unique constraint' },
    { context: 'Testing duplicate error' }
  );

  // Test permission denied
  handleError(
    { code: '42501', message: 'permission denied' },
    { context: 'Testing permission error' }
  );

  // Test network error
  handleError(
    new Error('NetworkError: Failed to fetch'),
    { context: 'Testing network error' }
  );
};
```

## Best Practices

1. **Always provide context**: Describe what operation failed
```typescript
// Good
handleError(error, { context: 'Creating task' });

// Bad
handleError(error);
```

2. **Use appropriate severity levels**
```typescript
// Critical errors
handleError(error, { severity: 'error' });

// Recoverable issues
handleError(error, { severity: 'warning' });

// Informational
handleError(error, { severity: 'info' });
```

3. **Silent errors for background operations**
```typescript
// Background polling - don't disturb the user
handleErrorSilently(error, 'Background sync');
```

4. **Combine with try-catch for unexpected errors**
```typescript
try {
  const result = await someOperation();
} catch (error) {
  handleError(error, { context: 'Performing operation' });
}
```

5. **Use custom callbacks for specific error handling**
```typescript
handleError(error, {
  context: 'Saving data',
  onError: (errorInfo) => {
    // Log to analytics
    analytics.track('error', errorInfo);

    // Redirect if needed
    if (isAuthError(error)) {
      navigate('/login');
    }
  },
});
```
