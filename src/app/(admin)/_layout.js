import { Stack } from "expo-router";

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="AdminLoginScreen" />
      <Stack.Screen name="AdminDashboardScreen" />
      <Stack.Screen name="UsersManagementScreen" />
    </Stack>
  );
}
