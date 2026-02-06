export interface PasswordStrength {
  score: number; // 0-4
  feedback: string[];
  isValid: boolean;
}

export interface PasswordRequirements {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
}

/**
 * Validates password against security requirements
 * @param password - The password to validate
 * @returns Object with validation results and feedback
 */
export function validatePassword(password: string): PasswordStrength {
  const requirements = checkPasswordRequirements(password);
  const feedback: string[] = [];
  let score = 0;

  // Check minimum length (8 characters)
  if (!requirements.minLength) {
    feedback.push("Password must be at least 8 characters long");
  } else {
    score++;
  }

  // Check for uppercase letter
  if (!requirements.hasUppercase) {
    feedback.push("Password must include at least one uppercase letter");
  } else {
    score++;
  }

  // Check for lowercase letter
  if (!requirements.hasLowercase) {
    feedback.push("Password must include at least one lowercase letter");
  } else {
    score++;
  }

  // Check for number
  if (!requirements.hasNumber) {
    feedback.push("Password must include at least one number");
  } else {
    score++;
  }

  // Additional score for special characters
  if (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    score = Math.min(4, score + 0.5);
  }

  // Additional score for length > 12
  if (password.length >= 12) {
    score = Math.min(4, score + 0.5);
  }

  const isValid = requirements.minLength &&
                  requirements.hasUppercase &&
                  requirements.hasLowercase &&
                  requirements.hasNumber;

  return {
    score: Math.floor(score),
    feedback,
    isValid,
  };
}

/**
 * Checks individual password requirements
 * @param password - The password to check
 * @returns Object with boolean values for each requirement
 */
export function checkPasswordRequirements(password: string): PasswordRequirements {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
  };
}

/**
 * Gets a numeric password strength score (0-4)
 * 0: Very weak
 * 1: Weak
 * 2: Fair
 * 3: Good
 * 4: Strong
 * @param password - The password to score
 * @returns Score from 0 to 4
 */
export function getPasswordStrengthScore(password: string): number {
  return validatePassword(password).score;
}

/**
 * Gets feedback messages for password strength
 * @param password - The password to evaluate
 * @returns Array of feedback messages
 */
export function getPasswordFeedback(password: string): string[] {
  return validatePassword(password).feedback;
}

/**
 * Gets a user-friendly label for password strength
 * @param score - The password strength score (0-4)
 * @returns String label describing the strength
 */
export function getPasswordStrengthLabel(score: number): string {
  switch (score) {
    case 0:
      return "Very Weak";
    case 1:
      return "Weak";
    case 2:
      return "Fair";
    case 3:
      return "Good";
    case 4:
      return "Strong";
    default:
      return "Unknown";
  }
}

/**
 * Gets a color for password strength indicator
 * @param score - The password strength score (0-4)
 * @returns Chakra UI color scheme
 */
export function getPasswordStrengthColor(score: number): string {
  switch (score) {
    case 0:
      return "red";
    case 1:
      return "orange";
    case 2:
      return "yellow";
    case 3:
      return "blue";
    case 4:
      return "green";
    default:
      return "gray";
  }
}
