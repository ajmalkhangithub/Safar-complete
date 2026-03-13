import { Stack } from "expo-router";

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="LoginScreen" />
      <Stack.Screen name="RegisterScreen" />
      <Stack.Screen name="OtpScreen" />
      <Stack.Screen name="ForgotPassword" />
      <Stack.Screen name="ForgotUsername" />
    </Stack>
  );
}
