# Error Handler Quick Reference

## Import

```typescript
import { useErrorHandler } from '../hooks/useErrorHandler';
```

## Basic Setup

```typescript
const { handleError, handleErrorSilently, showSuccess, showInfo } = useErrorHandler();
```

## Common Patterns

### 1. Database Operation with Error Handling

```typescript
const { data, error } = await supabase.from('tasks').insert(task);
if (error) {
  handleError(error, { context: 'Creating task' });
  return;
}
showSuccess('Task created');
```

### 2. Silent Background Operation

```typescript
const { error } = await supabase.from('logs').insert(log);
if (error) {
  handleErrorSilently(error, 'Background logging');
}
```

### 3. Update Operation

```typescript
const { error } = await supabase.from('tasks').update(data).eq('id', id);
if (error) {
  handleError(error, { context: 'Updating task' });
  return;
}
showSuccess('Task updated');
```

### 4. Delete Operation

```typescript
const { error } = await supabase.from('tasks').delete().eq('id', id);
if (error) {
  handleError(error, { context: 'Deleting task' });
  return;
}
showSuccess('Task deleted');
```

### 5. Load/Fetch Operation

```typescript
const { data, error } = await supabase.from('tasks').select('*');
if (error) {
  handleError(error, { context: 'Loading tasks' });
  return;
}
setTasks(data);
```

## Severity Levels

```typescript
// Critical error (default)
handleError(error, { context: 'Critical operation', severity: 'error' });

// Warning (recoverable)
handleError(error, { context: 'Optional feature', severity: 'warning' });

// Info (informational)
handleError(error, { context: 'Background sync', severity: 'info' });
```

## Custom Options

```typescript
handleError(error, {
  context: 'Important operation',
  severity: 'error',
  toastOptions: {
    duration: 8000,           // 8 seconds
    position: 'top',          // Position
    isClosable: true,         // Can close
  },
  onError: (errorInfo) => {
    // Custom logic
    console.log('Error occurred:', errorInfo);
  },
});
```

## Success Messages

```typescript
// Simple success
showSuccess('Operation completed');

// With custom options
showSuccess('Task created', {
  duration: 5000,
  position: 'bottom-right',
});
```

## Info Messages

```typescript
showInfo('Syncing in background');
```

## Error Code Reference

| Code | Message |
|------|---------|
| 23505 | "This item already exists" |
| 23503 | "Cannot delete - item in use" |
| 42501 | "Permission denied" |
| 08006 | "Connection failed" |
| PGRST116 | "No results found" |

## Context Examples

| Operation | Context String |
|-----------|---------------|
| Create | "Creating task" |
| Update | "Updating task" |
| Delete | "Deleting task" |
| Load | "Loading tasks" |
| Assign | "Assigning members" |
| Validate | "Validating input" |

## When to Use

| Situation | Method |
|-----------|--------|
| User-facing operation | `handleError()` |
| Background operation | `handleErrorSilently()` |
| Operation succeeded | `showSuccess()` |
| Informational message | `showInfo()` |

## Don't Forget

1. Always provide context
2. Use appropriate severity
3. Silent for background ops
4. Log for debugging
5. User-friendly messages

## Template

```typescript
const myOperation = async () => {
  const { data, error } = await supabase
    .from('table')
    .operation();

  if (error) {
    handleError(error, { context: 'Operation description' });
    return;
  }

  // Success logic
  showSuccess('Operation succeeded');
};
```
