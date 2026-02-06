import {
  Box,
  Button,
  Card,
  CardBody,
  FormControl,
  FormErrorMessage,
  FormHelperText,
  Heading,
  HStack,
  Input,
  Progress,
  Stack,
  Text,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import {
  validatePassword,
  checkPasswordRequirements,
  getPasswordStrengthLabel,
  getPasswordStrengthColor,
} from "../utils/validation";
import { INPUT_LIMITS, sanitizeEmail } from "../utils/sanitize";

export const AuthPage = () => {
  const toast = useToast();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  // Password validation
  const passwordValidation = validatePassword(password);
  const passwordRequirements = checkPasswordRequirements(password);
  const showPasswordValidation = mode === "signup" && passwordTouched && password.length > 0;

  const submit = async () => {
    const sanitizedEmail = sanitizeEmail(email);

    if (!sanitizedEmail || !password) {
      toast({ title: "Enter email and password", status: "warning" });
      return;
    }

    // Validate password strength for signup
    if (mode === "signup" && !passwordValidation.isValid) {
      toast({
        title: "Password is too weak",
        description: passwordValidation.feedback.join(". "),
        status: "error",
        duration: 5000,
      });
      return;
    }

    setLoading(true);
    const action =
      mode === "login"
        ? supabase.auth.signInWithPassword({ email: sanitizedEmail, password })
        : supabase.auth.signUp({ email: sanitizedEmail, password });

    const { error } = await action;
    setLoading(false);
    if (error) {
      toast({ title: error.message, status: "error" });
      return;
    }
    toast({ title: mode === "login" ? "Welcome back" : "Account created", status: "success" });
  };

  return (
    <Box px={5} py={12} maxW="420px" mx="auto">
      <Stack spacing={6} textAlign="center">
        <Heading size="lg">Homerun</Heading>
        <Text color="gray.600">Keep your family on top of every task.</Text>
      </Stack>
      <Card mt={8} borderRadius="24px">
        <CardBody>
          <Stack spacing={4}>
            <FormControl>
              <Input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={INPUT_LIMITS.EMAIL}
              />
            </FormControl>

            <FormControl isInvalid={showPasswordValidation && !passwordValidation.isValid}>
              <Input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setPasswordTouched(true);
                }}
                onBlur={() => setPasswordTouched(true)}
                maxLength={INPUT_LIMITS.PASSWORD}
              />

              {showPasswordValidation && (
                <VStack align="stretch" spacing={2} mt={2}>
                  {/* Password Strength Indicator */}
                  <Box>
                    <HStack justify="space-between" mb={1}>
                      <Text fontSize="xs" fontWeight="medium" color="gray.600">
                        Password Strength
                      </Text>
                      <Text
                        fontSize="xs"
                        fontWeight="bold"
                        color={`${getPasswordStrengthColor(passwordValidation.score)}.500`}
                      >
                        {getPasswordStrengthLabel(passwordValidation.score)}
                      </Text>
                    </HStack>
                    <Progress
                      value={(passwordValidation.score / 4) * 100}
                      size="sm"
                      colorScheme={getPasswordStrengthColor(passwordValidation.score)}
                      borderRadius="full"
                    />
                  </Box>

                  {/* Password Requirements Checklist */}
                  <VStack align="stretch" spacing={1}>
                    <Text
                      fontSize="xs"
                      color={passwordRequirements.minLength ? "green.600" : "gray.600"}
                    >
                      {passwordRequirements.minLength ? "✓" : "○"} At least 8 characters
                    </Text>
                    <Text
                      fontSize="xs"
                      color={passwordRequirements.hasUppercase ? "green.600" : "gray.600"}
                    >
                      {passwordRequirements.hasUppercase ? "✓" : "○"} One uppercase letter
                    </Text>
                    <Text
                      fontSize="xs"
                      color={passwordRequirements.hasLowercase ? "green.600" : "gray.600"}
                    >
                      {passwordRequirements.hasLowercase ? "✓" : "○"} One lowercase letter
                    </Text>
                    <Text
                      fontSize="xs"
                      color={passwordRequirements.hasNumber ? "green.600" : "gray.600"}
                    >
                      {passwordRequirements.hasNumber ? "✓" : "○"} One number
                    </Text>
                  </VStack>

                  {/* Error Messages */}
                  {!passwordValidation.isValid && passwordValidation.feedback.length > 0 && (
                    <FormErrorMessage>
                      {passwordValidation.feedback[0]}
                    </FormErrorMessage>
                  )}
                </VStack>
              )}

              {mode === "login" && (
                <FormHelperText fontSize="xs" color="gray.500">
                  Enter your password
                </FormHelperText>
              )}
            </FormControl>

            <Button
              colorScheme="green"
              onClick={submit}
              isLoading={loading}
              isDisabled={mode === "signup" && !passwordValidation.isValid && passwordTouched}
            >
              {mode === "login" ? "Log in" : "Create account"}
            </Button>
            <HStack justify="center">
              <Text fontSize="sm" color="gray.600">
                {mode === "login" ? "New here?" : "Already have an account?"}
              </Text>
              <Button
                size="sm"
                variant="link"
                onClick={() => {
                  setMode(mode === "login" ? "signup" : "login");
                  setPasswordTouched(false);
                }}
              >
                {mode === "login" ? "Sign up" : "Log in"}
              </Button>
            </HStack>
          </Stack>
        </CardBody>
      </Card>
    </Box>
  );
};