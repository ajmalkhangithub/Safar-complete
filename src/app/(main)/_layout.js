import { Stack } from "expo-router";

export default function MainLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="HomeScreen" />
      <Stack.Screen name="RoleSelectScreen" />
      <Stack.Screen name="SenderReceiverScreen" />
      <Stack.Screen name="SenderDashboardScreen" />
      <Stack.Screen name="SendPackageScreen" />
      <Stack.Screen name="PostPackageRequestScreen" />
      <Stack.Screen name="ReceiverDetailsScreen" />
      <Stack.Screen name="CheckoutScreen" />
      <Stack.Screen name="TrackCourierScreen" />
      <Stack.Screen name="MessageScreen" />
      <Stack.Screen name="OrderHistoryScreen" />
      <Stack.Screen name="ViewDetailsScreen" />
      <Stack.Screen name="WriteReviewScreen" />
      <Stack.Screen name="ProfileScreen" />
      <Stack.Screen name="EditProfileScreen" />
      <Stack.Screen name="ProfileSetupScreen" />
      <Stack.Screen name="PackageRequestsListScreen" />
      <Stack.Screen name="BookingRequestScreen" />
      <Stack.Screen name="BookingStatusScreen" />
      <Stack.Screen name="PaymentScreen" />
      <Stack.Screen name="DeliveryTrackingScreen" />
      <Stack.Screen name="PostDeliveryScreen" />
      <Stack.Screen name="TravelerDashboardScreen" />
      <Stack.Screen name="PostTripScreen" />
      <Stack.Screen name="TripListScreen" />
      <Stack.Screen name="TripDetailsScreen" />
      <Stack.Screen name="BookingManagementScreen" />
      <Stack.Screen name="BookingConfirmationScreen" />
      <Stack.Screen name="PayoutHistoryScreen" />
      <Stack.Screen name="DeliveryStatusManagementScreen" />
      <Stack.Screen name="WalletScreen" />
      <Stack.Screen name="NotificationSettingsScreen" />
      <Stack.Screen name="MyAddressScreen" />
      <Stack.Screen name="AddAddressScreen" />
      <Stack.Screen name="LanguageScreen" />
      <Stack.Screen name="HelpCenterScreen" />
      <Stack.Screen name="TermsOfServiceScreen" />
      <Stack.Screen name="PrivacyPolicyScreen" />
      <Stack.Screen name="NotificationsScreen" />
      <Stack.Screen name="TransactionHistoryScreen" />
      <Stack.Screen name="InboxScreen" />
      <Stack.Screen name="KYCVerificationScreen" />
      <Stack.Screen name="KYCPendingScreen" />
      <Stack.Screen name="SuccessScreen" />
    </Stack>
  );
}
