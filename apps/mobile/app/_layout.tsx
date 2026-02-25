import "../global.css";
import { Stack } from "expo-router";
import { AuthProvider } from "@/lib/auth-context";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          headerStyle: { backgroundColor: "#ffffff" },
          headerTintColor: "#0ea5e9",
          headerTitleStyle: { fontWeight: "600", color: "#111827" },
          headerBackButtonDisplayMode: "minimal",
        }}
      />
    </AuthProvider>
  );
}
