import { Box, Text } from "@chakra-ui/react";
import type { ReactNode } from "react";

export const EmptyState = ({ title, description, action }: { title: string; description: string; action?: ReactNode }) => (
  <Box
    borderWidth="1px"
    borderColor="#e3dbcf"
    borderRadius="24px"
    bg="white"
    p={8}
    textAlign="center"
    boxShadow="0 10px 24px rgba(31, 42, 36, 0.08)"
  >
    <Text fontSize="xl" fontWeight={700} mb={2} color="gray.700">
      {title}
    </Text>
    <Text color="gray.600" mb={action ? 6 : 0} fontSize="md">
      {description}
    </Text>
    {action}
  </Box>
);