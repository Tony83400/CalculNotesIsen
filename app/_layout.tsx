import React, { useEffect } from "react";
import { Stack, router, usePathname } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AppDataProvider, useAppData } from "../providers/AppData";
import { MultiAgendaProvider } from "../hooks/useMultiAgenda";
import { Colors } from "../constants/Colors";

export function AuthGuard() {
  const app = useAppData();
  const pathname = usePathname();

  useEffect(() => {
    if (!app.ready) return;
    if (app.user === null && pathname !== "/") {
      router.replace("/");
    }
  }, [app.ready, app.user, pathname]);

  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppDataProvider>
        <AuthGuard />
        <MultiAgendaProvider>
          <StatusBar style="dark" backgroundColor={Colors.background} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.background },
            }}
          />
        </MultiAgendaProvider>
      </AppDataProvider>
    </SafeAreaProvider>
  );
}
