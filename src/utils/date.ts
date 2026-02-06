/**
 * Date utility functions for the Homerun app
 *
 * All functions work with proper Date objects and ISO date strings (YYYY-MM-DD)
 * to ensure consistent date handling across the application.
 */

/**
 * Returns today's date as an ISO date string (YYYY-MM-DD)
 * @returns ISO date string for today
 */
export const todayString = (): string => {
  return new Date().toISOString().slice(0, 10);
};

/**
 * Parses a task date string into a Date object
 * @param dateString - ISO date string (YYYY-MM-DD) or null
 * @returns Date object or null if input is null
 */
export const parseTaskDate = (dateString: string | null): Date | null => {
  if (!dateString) {
    return null;
  }

  // Parse the ISO date string (YYYY-MM-DD) at midnight UTC
  const date = new Date(dateString + 'T00:00:00.000Z');

  // Validate the date is valid
  if (isNaN(date.getTime())) {
    console.warn(`Invalid date string: ${dateString}`);
    return null;
  }

  return date;
};

/**
 * Checks if a task is overdue based on its due date
 * @param dueDate - ISO date string (YYYY-MM-DD) or null
 * @returns true if the task is overdue, false otherwise
 */
export const isOverdue = (dueDate: string | null): boolean => {
  if (!dueDate) {
    return false;
  }

  const taskDate = parseTaskDate(dueDate);
  if (!taskDate) {
    return false;
  }

  // Get today at midnight for fair comparison
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return taskDate < today;
};

/**
 * Checks if a date is today
 * @param dateString - ISO date string (YYYY-MM-DD) or null
 * @returns true if the date is today, false otherwise
 */
export const isToday = (dateString: string | null): boolean => {
  if (!dateString) {
    return false;
  }

  const date = parseTaskDate(dateString);
  if (!date) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const compareDate = new Date(date);
  compareDate.setHours(0, 0, 0, 0);

  return compareDate.getTime() === today.getTime();
};

/**
 * Formats a date as a relative string (e.g., "Today", "Tomorrow", "Yesterday", or formatted date)
 * @param dateString - ISO date string (YYYY-MM-DD) or null
 * @returns Formatted relative date string
 */
export const formatRelativeDate = (dateString: string | null): string => {
  if (!dateString) {
    return 'No due date';
  }

  const date = parseTaskDate(dateString);
  if (!date) {
    return 'Invalid date';
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const compareDate = new Date(date);
  compareDate.setHours(0, 0, 0, 0);

  // Calculate difference in days
  const diffTime = compareDate.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Tomorrow';
  } else if (diffDays === -1) {
    return 'Yesterday';
  } else if (diffDays > 1 && diffDays <= 7) {
    return `In ${diffDays} days`;
  } else if (diffDays < -1 && diffDays >= -7) {
    return `${Math.abs(diffDays)} days ago`;
  } else {
    // Format as readable date for dates further away
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
    });
  }
};

/**
 * Formats a date for display in a standard format
 * @param dateString - ISO date string (YYYY-MM-DD) or null
 * @returns Formatted date string (e.g., "Jan 15, 2024")
 */
export const formatDate = (dateString: string | null): string => {
  if (!dateString) {
    return 'No date';
  }

  const date = parseTaskDate(dateString);
  if (!date) {
    return 'Invalid date';
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

/**
 * Gets the number of days until a due date
 * @param dueDate - ISO date string (YYYY-MM-DD) or null
 * @returns Number of days until due date (negative if overdue, null if no due date)
 */
export const getDaysUntilDue = (dueDate: string | null): number | null => {
  if (!dueDate) {
    return null;
  }

  const date = parseTaskDate(dueDate);
  if (!date) {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const compareDate = new Date(date);
  compareDate.setHours(0, 0, 0, 0);

  const diffTime = compareDate.getTime() - today.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
};