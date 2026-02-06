# Error Handling Flow Diagram

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Application Layer                            │
│  (Components: TasksPage, DashboardPage, etc.)                       │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          │ Uses
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    useErrorHandler Hook                              │
│  • handleError()                                                     │
│  • handleErrorSilently()                                            │
│  • showSuccess()                                                     │
│  • showInfo()                                                        │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          │ Calls
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  Error Handler Utilities                             │
│  • handleSupabaseError()                                            │
│  • formatErrorMessage()                                             │
│  • isAuthError()                                                    │
│  • isNetworkError()                                                 │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          │ Returns ErrorInfo
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      Toast Notification                              │
│  (Chakra UI Toast)                                                  │
└─────────────────────────────────────────────────────────────────────┘
```

## Error Flow Sequence

```
1. User Action
   │
   ▼
2. Component makes Supabase call
   │
   ▼
3. Error occurs
   │
   ▼
4. Component catches error
   │
   ▼
5. Calls handleError(error, { context })
   │
   ├─▶ Processes error through handleSupabaseError()
   │   │
   │   ├─▶ Checks error code mapping
   │   ├─▶ Checks error message patterns
   │   ├─▶ Determines if user-friendly
   │   └─▶ Returns ErrorInfo
   │
   ├─▶ Formats message with context
   │
   ├─▶ Determines toast status (error/warning/info)
   │
   ├─▶ Displays toast notification
   │
   └─▶ Logs error to console
```

## Error Processing Pipeline

```
Raw Error
   │
   ▼
┌─────────────────────┐
│  Error Detection    │
│  • Is it Supabase?  │
│  • Is it Network?   │
│  • Is it Auth?      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Code Mapping       │
│  • Check code map   │
│  • 23505 → "exists" │
│  • 42501 → "denied" │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Pattern Matching   │
│  • duplicate key    │
│  • network failed   │
│  • jwt expired      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Message Creation   │
│  • User-friendly?   │
│  • Add context?     │
│  • Format output    │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Logging            │
│  • Console.error    │
│  • With timestamp   │
│  • With context     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Notification       │
│  • Show toast       │
│  • Or silent        │
│  • Call callback    │
└─────────────────────┘
```

## Component Integration Pattern

### Before (Direct Toast Usage)
```
Component
   │
   ├─▶ Makes Supabase call
   │
   ├─▶ Gets error
   │
   └─▶ toast({ title: error.message, status: "error" })
       (Technical error shown to user)
```

### After (Centralized Error Handler)
```
Component
   │
   ├─▶ Makes Supabase call
   │
   ├─▶ Gets error
   │
   └─▶ handleError(error, { context: "Creating task" })
       │
       └─▶ Error Handler
           │
           ├─▶ Maps error code
           ├─▶ Formats message
           ├─▶ Adds context
           ├─▶ Logs for debugging
           └─▶ Shows user-friendly toast
```

## Error Types and Handling

```
┌──────────────────────────────────────────────────────────────┐
│                     Error Categories                          │
└──────────────────────────────────────────────────────────────┘

Database Errors (23xxx, 42xxx)
   └─▶ handleError() → User-friendly message + Toast
       Examples: "Item already exists", "Permission denied"

Network Errors
   └─▶ handleError() → Retry suggestion + Warning toast
       Example: "Check your connection and try again"

Authentication Errors (JWT)
   └─▶ handleError() → Redirect to login + Warning toast
       Example: "Session expired, please sign in"

Validation Errors
   └─▶ handleError() → Field-specific message + Warning toast
       Example: "Required information is missing"

Background Errors
   └─▶ handleErrorSilently() → Log only, no toast
       Example: Polling failures, sync errors
```

## Success Flow

```
User Action
   │
   ▼
Component Operation
   │
   ▼
Success
   │
   ▼
showSuccess("Operation completed")
   │
   ▼
Green Toast Notification
```

## Example: Task Creation Flow

```
User clicks "Create Task"
   │
   ▼
TasksPage.saveTask()
   │
   ├─▶ Validates input
   │   └─▶ If invalid: handleError(validationError, { context: "Validating task" })
   │
   ├─▶ Calls supabase.from('tasks').insert()
   │   │
   │   ├─▶ Success
   │   │   └─▶ showSuccess("Task created")
   │   │
   │   └─▶ Error (e.g., 23505 - duplicate)
   │       └─▶ handleError(error, { context: "Creating task" })
   │           │
   │           └─▶ User sees: "Creating task: This item already exists"
   │
   └─▶ Assigns task members
       │
       └─▶ If error: handleError(error, { context: "Assigning task members" })
```

## Data Flow

```
┌──────────────┐
│  Component   │
└──────┬───────┘
       │ error, context
       ▼
┌──────────────────┐
│ useErrorHandler  │
└──────┬───────────┘
       │ error, context
       ▼
┌──────────────────────┐
│ handleSupabaseError  │
└──────┬───────────────┘
       │ ErrorInfo
       ▼
┌──────────────────┐
│ formatMessage    │
└──────┬───────────┘
       │ formatted string
       ▼
┌──────────────────┐
│  Chakra Toast    │
└──────────────────┘
```

## Files and Responsibilities

```
src/utils/errorHandler.ts
   ├─▶ handleSupabaseError()     : Core error processing
   ├─▶ formatErrorMessage()      : Format output
   ├─▶ isAuthError()             : Error classification
   └─▶ isNetworkError()          : Error classification

src/hooks/useErrorHandler.ts
   ├─▶ handleError()             : Main error handler with toast
   ├─▶ handleErrorSilently()     : Silent error logging
   ├─▶ showSuccess()             : Success notifications
   └─▶ showInfo()                : Info notifications

src/pages/TasksPage.tsx
   ├─▶ Uses handleError() for all operations
   └─▶ Provides context for each error

src/pages/DashboardPage.tsx
   ├─▶ Uses handleError() for all operations
   └─▶ Provides context for each error

src/hooks/useFamily.ts
   └─▶ Uses handleErrorSilently() for background loading
```

## Error Severity Levels

```
┌─────────────┬──────────────────────┬────────────────┐
│  Severity   │  Use Case            │  Toast Color   │
├─────────────┼──────────────────────┼────────────────┤
│  error      │  Critical failures   │  Red           │
│  warning    │  Recoverable issues  │  Orange        │
│  info       │  Informational       │  Blue          │
│  success    │  Operations succeed  │  Green         │
└─────────────┴──────────────────────┴────────────────┘
```

## Configuration Options

```typescript
handleError(error, {
  context: string,              // Required: Operation description
  severity: 'error' | 'warning' | 'info',  // Optional: Default 'error'
  showToast: boolean,           // Optional: Default true
  toastOptions: {
    duration: number,           // Toast display duration
    position: string,           // Toast position
    isClosable: boolean,        // Can user close?
  },
  onError: (errorInfo) => {}    // Optional: Custom callback
});
```

## Benefits Summary

```
┌────────────────────────────────────────────────────────────┐
│  Before                    │  After                         │
├────────────────────────────┼────────────────────────────────┤
│  • Inconsistent messages   │  • Uniform error messages      │
│  • Technical jargon        │  • User-friendly language      │
│  • No context              │  • Clear context               │
│  • Hard to debug           │  • Comprehensive logging       │
│  • Scattered logic         │  • Centralized handling        │
│  • Silent failures         │  • Proper error tracking       │
└────────────────────────────┴────────────────────────────────┘
```
