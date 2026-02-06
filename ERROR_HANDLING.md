# Centralized Error Handling

This document explains the centralized error handling system implemented in the Homerun app.

## Overview

The error handling system consists of two main components:

1. **`utils/errorHandler.ts`** - Core error handling utilities
2. **`hooks/useErrorHandler.ts`** - React hook for error handling with toast notifications

## Features

### Error Handler Utilities (`utils/errorHandler.ts`)

- **Supabase Error Mapping**: Automatically maps PostgreSQL error codes to user-friendly messages
- **Pattern Matching**: Recognizes common error patterns (duplicate keys, foreign key violations, network errors, etc.)
- **Context Tracking**: Includes context about what operation was being performed
- **Debug Logging**: Logs errors with timestamps for debugging
- **Error Classification**: Helpers to identify auth errors, network errors, etc.

### useErrorHandler Hook (`hooks/useErrorHandler.ts`)

A React hook that provides:

- `handleError(error, options)` - Main error handler with toast notifications
- `handleErrorSilently(error, context)` - Logs errors without showing toasts
- `showSuccess(message, options)` - Displays success notifications
- `showInfo(message, options)` - Displays info notifications

## Usage Examples

### Basic Error Handling

```typescript
import { useErrorHandler } from '../hooks/useErrorHandler';

function MyComponent() {
  const { handleError, showSuccess } = useErrorHandler();

  const createTask = async () => {
    const { data, error } = await supabase
      .from('tasks')
      .insert({ title: 'New Task' });

    if (error) {
      handleError(error, { context: 'Creating task' });
      return;
    }

    showSuccess('Task created successfully');
  };

  return <button onClick={createTask}>Create Task</button>;
}
```

### Silent Error Handling

For operations that shouldn't display errors to users (like background polling):

```typescript
const { handleErrorSilently } = useErrorHandler();

const loadData = async () => {
  const { data, error } = await supabase
    .from('data')
    .select('*');

  if (error) {
    // Logs the error but doesn't show a toast
    handleErrorSilently(error, 'Loading background data');
    return;
  }

  setData(data);
};
```

### Custom Error Options

```typescript
handleError(error, {
  context: 'Deleting task',
  severity: 'warning',
  showToast: true,
  toastOptions: {
    duration: 8000,
    position: 'bottom-right',
  },
  onError: (errorInfo) => {
    // Custom error handling logic
    console.log('Error details:', errorInfo);
  },
});
```

## Error Code Mappings

The system automatically maps common PostgreSQL errors:

| Error Code | User-Friendly Message |
|------------|----------------------|
| 23505 | "This item already exists" |
| 23503 | "Cannot delete this item because it is being used elsewhere" |
| 23502 | "Required information is missing" |
| 42501 | "You don't have permission to perform this action" |
| PGRST116 | "The query returned no results" |

## Pattern Matching

The system also recognizes error patterns:

- Duplicate key violations
- Foreign key constraints
- Network failures
- JWT expiration
- Invalid authentication

## Updated Files

The following files have been updated to use the centralized error handler:

### 1. `hooks/useFamily.ts`
- Replaced silent failures with `handleErrorSilently`
- Logs errors for debugging while maintaining clean UI

### 2. `pages/TasksPage.tsx`
- Replaced all direct `toast` error calls with `handleError`
- Added context to all error messages
- Uses `showSuccess` for success notifications

### 3. `pages/DashboardPage.tsx`
- Replaced all direct `toast` error calls with `handleError`
- Added context to all error messages
- Uses `showSuccess` for success notifications

## Benefits

1. **Consistency**: All errors are handled the same way across the app
2. **User-Friendly**: Technical errors are translated to understandable messages
3. **Debugging**: All errors are logged with context and timestamps
4. **Maintainability**: Error handling logic is centralized in one place
5. **Flexibility**: Easy to customize error behavior per operation

## Best Practices

1. **Always provide context**: Use the `context` option to describe what operation failed
   ```typescript
   handleError(error, { context: 'Creating task' });
   ```

2. **Use appropriate severity**: Set `severity` based on error impact
   - `error` - Critical failures
   - `warning` - Recoverable issues
   - `info` - Informational messages

3. **Silent errors for background operations**: Use `handleErrorSilently` for polling or background tasks

4. **Specific success messages**: Use clear, actionable success messages
   ```typescript
   showSuccess('Task created successfully');
   ```

5. **Custom callbacks when needed**: Use `onError` callback for additional error handling logic
   ```typescript
   handleError(error, {
     context: 'Saving data',
     onError: (errorInfo) => {
       // Log to analytics, redirect, etc.
     },
   });
   ```

## Future Enhancements

Possible improvements to the error handling system:

- Integration with error tracking services (Sentry, LogRocket, etc.)
- Rate limiting for repeated errors
- Error recovery suggestions
- Offline error queuing
- User-specific error preferences
