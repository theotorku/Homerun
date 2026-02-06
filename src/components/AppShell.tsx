import type { ReactNode } from "react";
import {
  Box,
  Flex,
  HStack,
  IconButton,
  Text,
  useDisclosure,
  VStack,
  Drawer,
  DrawerContent,
  DrawerOverlay,
  DrawerCloseButton,
  DrawerHeader,
  DrawerBody,
  Button,
} from "@chakra-ui/react";
import { NavLink } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

interface AppShellProps {
  children: ReactNode;
  familyName?: string;
}

const navItems = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Tasks", to: "/tasks" },
  { label: "Activity", to: "/activity" },
];

export const AppShell = ({ children, familyName }: AppShellProps) => {
  const { isOpen, onOpen, onClose } = useDisclosure();

  return (
    <Box minH="100vh" bg="linear-gradient(180deg, #f7f4ef 0%, #f0ece3 100%)">
      <Flex
        as="header"
        align="center"
        justify="space-between"
        px={5}
        py={4}
        bg="white"
        borderBottom="1px solid"
        borderColor="#efe7db"
        position="sticky"
        top={0}
        zIndex={10}
      >
        <HStack spacing={3}>
          <IconButton
            aria-label="Open navigation"
            icon={<span style={{ fontSize: "20px" }}>☰</span>}
            variant="ghost"
            onClick={onOpen}
          />
          <VStack align="start" spacing={0}>
            <Text fontSize="xs" textTransform="uppercase" color="gray.500">
              Homerun
            </Text>
            <Text fontSize="md" fontWeight={700}>
              {familyName ?? "Your family"}
            </Text>
          </VStack>
        </HStack>
        <Button size="sm" variant="outline" onClick={() => supabase.auth.signOut()}>
          Sign out
        </Button>
      </Flex>

      <Drawer placement="left" isOpen={isOpen} onClose={onClose}>
        <DrawerOverlay />
        <DrawerContent>
          <DrawerCloseButton />
          <DrawerHeader>Navigate</DrawerHeader>
          <DrawerBody>
            <VStack align="stretch" spacing={2}>
              {navItems.map((item) => (
                <Button
                  key={item.to}
                  as={NavLink}
                  to={item.to}
                  variant="ghost"
                  justifyContent="flex-start"
                  onClick={onClose}
                >
                  {item.label}
                </Button>
              ))}
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      <Box as="main" px={5} py={6} maxW="960px" mx="auto">
        {children}
      </Box>
    </Box>
  );
};