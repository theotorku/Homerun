/**
 * Maximum length constants for different input fields
 */
export const INPUT_LIMITS = {
  // Authentication fields
  EMAIL: 255,
  PASSWORD: 128,

  // Task fields
  TASK_TITLE: 200,
  TASK_DESCRIPTION: 2000,
  RECURRENCE_RULE: 100,

  // Family fields
  FAMILY_NAME: 100,

  // General text inputs
  SHORT_TEXT: 100,
  MEDIUM_TEXT: 500,
  LONG_TEXT: 2000,
} as const;

/**
 * Sanitizes text input by trimming whitespace and removing potentially harmful characters
 * @param input - The text input to sanitize
 * @param preserveNewlines - Whether to preserve newline characters (default: false)
 * @returns Sanitized text
 */
export function sanitizeText(input: string, preserveNewlines = false): string {
  if (!input) return "";

  let sanitized = input;

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, "");

  // Remove control characters except newlines and tabs if preserveNewlines is true
  if (preserveNewlines) {
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  } else {
    sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, "");
  }

  // Trim whitespace from start and end
  sanitized = sanitized.trim();

  // Replace multiple spaces with single space (except when preserving newlines)
  if (!preserveNewlines) {
    sanitized = sanitized.replace(/\s+/g, " ");
  }

  return sanitized;
}

/**
 * Limits the length of an input string
 * @param input - The input string to limit
 * @param maxLength - Maximum allowed length
 * @returns Truncated string
 */
export function limitLength(input: string, maxLength: number): string {
  if (!input) return "";
  return input.slice(0, maxLength);
}

/**
 * Sanitizes and limits text input
 * @param input - The text input to process
 * @param maxLength - Maximum allowed length
 * @param preserveNewlines - Whether to preserve newline characters
 * @returns Sanitized and length-limited text
 */
export function sanitizeAndLimit(
  input: string,
  maxLength: number,
  preserveNewlines = false
): string {
  const sanitized = sanitizeText(input, preserveNewlines);
  return limitLength(sanitized, maxLength);
}

/**
 * Sanitizes email input
 * @param email - The email to sanitize
 * @returns Sanitized email in lowercase
 */
export function sanitizeEmail(email: string): string {
  const sanitized = sanitizeText(email);
  return limitLength(sanitized.toLowerCase(), INPUT_LIMITS.EMAIL);
}

/**
 * Sanitizes task title
 * @param title - The task title to sanitize
 * @returns Sanitized task title
 */
export function sanitizeTaskTitle(title: string): string {
  return sanitizeAndLimit(title, INPUT_LIMITS.TASK_TITLE, false);
}

/**
 * Sanitizes task description
 * @param description - The task description to sanitize
 * @returns Sanitized task description
 */
export function sanitizeTaskDescription(description: string): string {
  return sanitizeAndLimit(description, INPUT_LIMITS.TASK_DESCRIPTION, true);
}

/**
 * Sanitizes recurrence rule
 * @param rule - The recurrence rule to sanitize
 * @returns Sanitized recurrence rule
 */
export function sanitizeRecurrenceRule(rule: string): string {
  return sanitizeAndLimit(rule, INPUT_LIMITS.RECURRENCE_RULE, false);
}

/**
 * Sanitizes family name
 * @param name - The family name to sanitize
 * @returns Sanitized family name
 */
export function sanitizeFamilyName(name: string): string {
  return sanitizeAndLimit(name, INPUT_LIMITS.FAMILY_NAME, false);
}

/**
 * Validates if input exceeds maximum length
 * @param input - The input to check
 * @param maxLength - Maximum allowed length
 * @returns True if input is within limit
 */
export function isWithinLimit(input: string, maxLength: number): boolean {
  return input.length <= maxLength;
}

/**
 * Gets remaining character count
 * @param input - The current input
 * @param maxLength - Maximum allowed length
 * @returns Number of remaining characters
 */
export function getRemainingChars(input: string, maxLength: number): number {
  return Math.max(0, maxLength - input.length);
}

/**
 * Checks if input is approaching the limit (>90% of max length)
 * @param input - The current input
 * @param maxLength - Maximum allowed length
 * @returns True if approaching limit
 */
export function isApproachingLimit(input: string, maxLength: number): boolean {
  return input.length >= maxLength * 0.9;
}
