import {
  Box,
  Button,
  Card,
  CardBody,
  FormControl,
  FormHelperText,
  Heading,
  Input,
  Stack,
  Text,
  useToast,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import {
  INPUT_LIMITS,
  sanitizeFamilyName,
  getRemainingChars,
  isApproachingLimit,
} from "../utils/sanitize";

export const FamilySetupPage = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [familyName, setFamilyName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const code = searchParams.get("code");
    if (code) {
      setInviteCode(code);
    }
  }, [searchParams]);

  const createFamily = async () => {
    const sanitizedName = sanitizeFamilyName(familyName);
    if (!sanitizedName) {
      toast({ title: "Enter a family name", status: "warning" });
      return;
    }
    setLoading(true);
    const { data: family, error } = await supabase
      .from("families")
      .insert({ name: sanitizedName })
      .select()
      .single();

    if (error || !family) {
      setLoading(false);
      toast({ title: error?.message ?? "Unable to create family", status: "error" });
      return;
    }

    const { error: memberError } = await supabase.from("family_members").insert({
      family_id: family.id,
      role: "admin",
    });

    setLoading(false);
    if (memberError) {
      toast({ title: memberError.message, status: "error" });
      return;
    }

    toast({ title: "Family created", status: "success" });
    navigate("/dashboard", { replace: true });
  };

  const joinFamily = async () => {
    if (!inviteCode.trim()) {
      toast({ title: "Enter an invite code", status: "warning" });
      return;
    }
    setLoading(true);
    const { error } = await supabase.rpc("join_family_by_invite", {
      invite_code_input: inviteCode.trim(),
    });
    setLoading(false);

    if (error) {
      toast({ title: error.message, status: "error" });
      return;
    }

    toast({ title: "Joined family", status: "success" });
    navigate("/dashboard", { replace: true });
  };

  return (
    <Box px={5} py={10} maxW="520px" mx="auto">
      <Stack spacing={6} textAlign="center">
        <Heading size="lg">Set up your family</Heading>
        <Text color="gray.600">Create a new family or join with an invite code.</Text>
      </Stack>
      <Stack spacing={6} mt={8}>
        <Card borderRadius="24px">
          <CardBody>
            <Stack spacing={4}>
              <Text fontWeight={600}>Create a new family</Text>
              <FormControl>
                <Input
                  placeholder="The Martins"
                  value={familyName}
                  onChange={(event) => setFamilyName(event.target.value)}
                  maxLength={INPUT_LIMITS.FAMILY_NAME}
                />
                <FormHelperText fontSize="xs" color={isApproachingLimit(familyName, INPUT_LIMITS.FAMILY_NAME) ? "orange.500" : "gray.500"}>
                  {getRemainingChars(familyName, INPUT_LIMITS.FAMILY_NAME)} characters remaining
                </FormHelperText>
              </FormControl>
              <Button colorScheme="green" onClick={createFamily} isLoading={loading}>
                Create family
              </Button>
            </Stack>
          </CardBody>
        </Card>
        <Card borderRadius="24px">
          <CardBody>
            <Stack spacing={4}>
              <Text fontWeight={600}>Join with invite code</Text>
              <Input
                placeholder="Invite code"
                value={inviteCode}
                onChange={(event) => setInviteCode(event.target.value)}
              />
              <Button variant="outline" onClick={joinFamily} isLoading={loading}>
                Join family
              </Button>
            </Stack>
          </CardBody>
        </Card>
      </Stack>
    </Box>
  );
};