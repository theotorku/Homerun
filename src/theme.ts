import { extendTheme } from "@chakra-ui/react";

export const theme = extendTheme({
  styles: {
    global: {
      body: {
        bg: "#f7f4ef",
        color: "#1f2a24",
      },
    },
  },
  fonts: {
    heading: "Newsreader, serif",
    body: "Manrope, sans-serif",
  },
  colors: {
    brand: {
      50: "#f2f7f3",
      100: "#d7e6dc",
      200: "#b9d4c2",
      300: "#93b9a0",
      400: "#6f9d82",
      500: "#4d7f65",
      600: "#3b654f",
      700: "#2d4c3c",
      800: "#1f352a",
      900: "#132119",
    },
    accent: {
      500: "#f19a5b",
    },
  },
  components: {
    Button: {
      baseStyle: {
        borderRadius: "999px",
        fontWeight: 600,
      },
    },
    Card: {
      baseStyle: {
        container: {
          borderRadius: "24px",
          borderColor: "#e3dbcf",
          boxShadow: "0 10px 30px rgba(33, 40, 36, 0.08)",
        },
      },
    },
  },
});