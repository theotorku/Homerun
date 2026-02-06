import { Center, Spinner, Text, VStack } from "@chakra-ui/react";

export const LoadingScreen = ({ message }: { message?: string }) => (
  <Center minH="60vh">
    <VStack spacing={3}>
      <Spinner size="lg" color="brand.500" />
      <Text color="gray.500">{message ?? "Loading..."}</Text>
    </VStack>
  </Center>
);