import { PostgrestError } from "@supabase/supabase-js";

/**
 * Structured error information returned by error handling utilities
 */
export interface ErrorInfo {
  message: string;
  code?: string;
  context?: string;
  details?: string;
  isUserFriendly: boolean;
}

/**
 * Common Supabase/PostgreSQL error codes mapped to user-friendly messages
 */
const ERROR_CODE_MESSAGES: Record<string, string> = {
  // Authentication errors
  "23505": "This item already exists",
  "23503": "Cannot delete this item because it is being used elsewhere",
  "23502": "Required information is missing",
  "22P02": "Invalid data format provided",

  // Permission errors
  "42501": "You don't have permission to perform this action",
  "42P01": "The requested resource was not found",

  // Connection errors
  "57P01": "Connection to the database was lost. Please try again",
  "08006": "Connection failed. Please check your internet connection",

  // Data validation errors
  "22001": "The provided text is too long",
  "23514": "The data doesn't meet validation requirements",

  // General errors
  "PGRST116": "The query returned no results",
  "PGRST301": "The requested resource was not found",
};

/**
 * Maps specific error patterns to user-friendly messages
 */
const ERROR_PATTERN_MESSAGES: Array<{ pattern: RegExp; message: string }> = [
  {
    pattern: /duplicate key value violates unique constraint/i,
    message: "This item already exists in your family",
  },
  {
    pattern: /foreign key constraint/i,
    message: "Cannot perform this action due to related data",
  },
  {
    pattern: /network request failed/i,
    message: "Network error. Please check your internet connection",
  },
  {
    pattern: /jwt expired/i,
    message: "Your session has expired. Please sign in again",
  },
  {
    pattern: /invalid jwt/i,
    message: "Authentication failed. Please sign in again",
  },
];

/**
 * Extracts meaningful context from error details
 */
function extractErrorContext(error: PostgrestError): string | undefined {
  if (error.hint) return error.hint;
  if (error.details) return error.details;
  return undefined;
}

/**
 * Determines if an error message is safe to show to users
 */
function isUserFriendlyMessage(message: string): boolean {
  const technicalPatterns = [
    /\bSQL\b/i,
    /\bpostgres/i,
    /\btable\b/i,
    /\bcolumn\b/i,
    /\bconstraint\b/i,
    /\bfunction\b/i,
    /\brelation\b/i,
  ];

  return !technicalPatterns.some((pattern) => pattern.test(message));
}

/**
 * Handles Supabase/PostgreSQL errors with context and returns user-friendly messages
 *
 * @param error - The Supabase error object
 * @param context - Optional context about what operation was being performed
 * @returns Structured error information
 */
export function handleSupabaseError(
  error: PostgrestError | Error | unknown,
  context?: string
): ErrorInfo {
  // Log error for debugging (can be enhanced with proper logging service)
  console.error("[Supabase Error]", {
    error,
    context,
    timestamp: new Date().toISOString(),
  });

  // Handle non-Supabase errors
  if (!(error && typeof error === "object" && "code" in error)) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred";
    return {
      message: errorMessage,
      context,
      isUserFriendly: false,
    };
  }

  const postgrestError = error as PostgrestError;

  // Check if we have a mapped error code
  if (postgrestError.code && ERROR_CODE_MESSAGES[postgrestError.code]) {
    return {
      message: ERROR_CODE_MESSAGES[postgrestError.code],
      code: postgrestError.code,
      context,
      details: extractErrorContext(postgrestError),
      isUserFriendly: true,
    };
  }

  // Check error message patterns
  for (const { pattern, message } of ERROR_PATTERN_MESSAGES) {
    if (pattern.test(postgrestError.message)) {
      return {
        message,
        code: postgrestError.code,
        context,
        details: postgrestError.message,
        isUserFriendly: true,
      };
    }
  }

  // Determine if the original message is user-friendly
  const userFriendly = isUserFriendlyMessage(postgrestError.message);

  return {
    message: userFriendly
      ? postgrestError.message
      : "Something went wrong. Please try again",
    code: postgrestError.code,
    context,
    details: postgrestError.message,
    isUserFriendly: userFriendly,
  };
}

/**
 * Formats error message with context for display
 */
export function formatErrorMessage(errorInfo: ErrorInfo): string {
  if (errorInfo.context) {
    return `${errorInfo.context}: ${errorInfo.message}`;
  }
  return errorInfo.message;
}

/**
 * Helper to check if an error is a specific type
 */
export function isAuthError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const postgrestError = error as PostgrestError;
  return (
    postgrestError.code === "42501" ||
    /jwt expired|invalid jwt|unauthorized/i.test(postgrestError.message)
  );
}

/**
 * Helper to check if an error is a network error
 */
export function isNetworkError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const errorObj = error as Error;
  return /network|fetch|connection/i.test(errorObj.message);
}
