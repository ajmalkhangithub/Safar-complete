import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { View, ActivityIndicator, StyleSheet } from "react-native";

const BASE_URL = "http://192.168.100.8:5000/api/profile";

/**
 * KYC Guard Component
 * Protects screens by checking if user has approved KYC status
 * Redirects to appropriate screen based on KYC status
 */
export default function withKYCGuard(WrappedComponent) {
  return function KYCGuardedComponent(props) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [kycApproved, setKycApproved] = useState(false);

    useEffect(() => {
      checkKYCStatus();
    }, []);

    const checkKYCStatus = async () => {
      try {
        const userId = await AsyncStorage.getItem("userId");
        if (!userId) {
          // No user session, redirect to login
          router.replace("/(auth)/LoginScreen");
          return;
        }

        // Fetch KYC status from backend
        const response = await axios.get(`${BASE_URL}/${userId}/kyc-status`);
        const kycStatus = response.data.kycStatus || 'not_submitted';
        console.log('KYCGuard - User:', userId, 'Status:', kycStatus);

        if (kycStatus === "approved") {
          // KYC is approved, allow access
          setKycApproved(true);
          setLoading(false);
        } else if (kycStatus === "not_submitted") {
          // KYC not submitted, redirect to verification
          router.replace("/(main)/KYCVerificationScreen");
        } else if (kycStatus === "pending" || kycStatus === "rejected") {
          // KYC pending or rejected, redirect to pending screen
          router.replace("/(main)/KYCPendingScreen");
        }
      } catch (error) {
        console.error("KYC status check error:", error);
        // On error, assume KYC not done and redirect to verification
        router.replace("/(main)/KYCVerificationScreen");
      }
    };

    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
        </View>
      );
    }

    if (!kycApproved) {
      // This shouldn't render as we redirect above, but just in case
      return null;
    }

    // Render the wrapped component if KYC is approved
    return <WrappedComponent {...props} />;
  };
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },
});
