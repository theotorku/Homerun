import { useToast, type UseToastOptions } from "@chakra-ui/react";
import { useCallback } from "react";
import {
  handleSupabaseError,
  formatErrorMessage,
  isAuthError,
  isNetworkError,
  type ErrorInfo,
} from "../utils/errorHandler";

/**
 * Error severity levels for different toast styles
 */
export type ErrorSeverity = "error" | "warning" | "info";

/**
 * Options for handling errors
 */
export interface HandleErrorOptions {
  /** Context about what operation was being performed */
  context?: string;
  /** Severity level for the toast notification */
  severity?: ErrorSeverity;
  /** Whether to show a toast notification */
  showToast?: boolean;
  /** Custom toast options to override defaults */
  toastOptions?: Partial<UseToastOptions>;
  /** Callback to execute after handling the error */
  onError?: (errorInfo: ErrorInfo) => void;
}

/**
 * Custom hook for centralized error handling with toast notifications
 *
 * @example
 * ```tsx
 * const { handleError } = useErrorHandler();
 *
 * try {
 *   const { data, error } = await supabase.from('tasks').insert(task);
 *   if (error) handleError(error, { context: 'Creating task' });
 * } catch (err) {
 *   handleError(err, { context: 'Creating task' });
 * }
 * ```
 */
export function useErrorHandler() {
  const toast = useToast();

  /**
   * Handles an error with optional context and displays a toast notification
   */
  const handleError = useCallback(
    (error: unknown, options: HandleErrorOptions = {}) => {
      const {
        context,
        severity = "error",
        showToast = true,
        toastOptions = {},
        onError,
      } = options;

      // Process the error
      const errorInfo = handleSupabaseError(error, context);

      // Determine toast status based on error type or severity
      let status: "error" | "warning" | "info" = severity;

      if (isAuthError(error)) {
        status = "warning";
      } else if (isNetworkError(error)) {
        status = "warning";
      }

      // Show toast notification if enabled
      if (showToast) {
        const message = formatErrorMessage(errorInfo);

        toast({
          title: status === "error" ? "Error" : status === "warning" ? "Warning" : "Info",
          description: message,
          status,
          duration: 5000,
          isClosable: true,
          position: "top",
          ...toastOptions,
        });
      }

      // Call custom error handler if provided
      if (onError) {
        onError(errorInfo);
      }

      return errorInfo;
    },
    [toast]
  );

  /**
   * Handles an error with success fallback
   * Useful for operations that might fail but shouldn't block the user
   */
  const handleErrorSilently = useCallback(
    (error: unknown, context?: string): ErrorInfo => {
      return handleError(error, {
        context,
        showToast: false,
      });
    },
    [handleError]
  );

  /**
   * Shows a success toast notification
   */
  const showSuccess = useCallback(
    (message: string, options: Partial<UseToastOptions> = {}) => {
      toast({
        title: "Success",
        description: message,
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "top",
        ...options,
      });
    },
    [toast]
  );

  /**
   * Shows an info toast notification
   */
  const showInfo = useCallback(
    (message: string, options: Partial<UseToastOptions> = {}) => {
      toast({
        title: "Info",
        description: message,
        status: "info",
        duration: 4000,
        isClosable: true,
        position: "top",
        ...options,
      });
    },
    [toast]
  );

  return {
    handleError,
    handleErrorSilently,
    showSuccess,
    showInfo,
  };
}
