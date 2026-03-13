import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/profile";

export default function KYCPendingScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [kycStatus, setKycStatus] = useState(null);
  const [kycData, setKycData] = useState(null);

  useEffect(() => {
    checkKYCStatus();
  }, []);

  const checkKYCStatus = async () => {
    try {
      const userId = await AsyncStorage.getItem("userId");
      if (!userId) {
        Alert.alert("Error", "Session expired. Please login again.");
        router.replace("/(auth)/LoginScreen");
        return;
      }

      const response = await axios.get(`${BASE_URL}/${userId}/kyc-status`);
      const kycStatus = response.data.kycStatus || 'not_submitted';
      
      console.log('KYCPendingScreen - User:', userId, 'Status:', kycStatus);
      setKycStatus(kycStatus);
      setKycData(response.data);

      // If approved, get user roles and navigate to appropriate dashboard
      if (kycStatus === "approved") {
        try {
          const userDataString = await AsyncStorage.getItem('userData');
          const userData = userDataString ? JSON.parse(userDataString) : null;
          
          // Fetch user roles
          const rolesResponse = await axios.get(
            `http://192.168.100.8:5000/api/role/${userId}`
          );
          const rolesData = rolesResponse.data.data;

          setTimeout(() => {
            if (rolesData.isDualRole) {
              router.replace({
                pathname: "/(main)/CombinedDashboardScreen",
                params: { userId },
              });
            } else if (userData?.role === "traveler") {
              router.replace({
                pathname: "/(main)/TravelerDashboardScreen",
                params: { userId },
              });
            } else {
              router.replace({
                pathname: "/(main)/SenderDashboardScreen",
                params: { userId },
              });
            }
          }, 2000);
        } catch (rolesError) {
          console.error("Error fetching roles:", rolesError);
          // Fallback to combined dashboard
          setTimeout(() => {
            router.replace("/(main)/CombinedDashboardScreen");
          }, 2000);
        }
      }
    } catch (error) {
      console.error("KYC status check error:", error);
      Alert.alert("Error", "Failed to check KYC status");
    } finally {
      setLoading(false);
    }
  };

  const handleResubmit = () => {
    router.replace("/(main)/KYCVerificationScreen");
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
          <Text style={styles.loadingText}>Checking KYC status...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (kycStatus === "rejected") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <View style={[styles.iconContainer, styles.rejectedIcon]}>
            <Ionicons name="close-circle" size={80} color="#F44336" />
          </View>
          <Text style={styles.title}>KYC Rejected</Text>
          <Text style={styles.message}>
            Your KYC documents have been rejected. Please review the reason below and resubmit with correct documents.
          </Text>
          
          {kycData?.kycRejectionReason && (
            <View style={styles.reasonCard}>
              <Text style={styles.reasonLabel}>Rejection Reason:</Text>
              <Text style={styles.reasonText}>{kycData.kycRejectionReason}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.resubmitButton} onPress={handleResubmit}>
            <Ionicons name="refresh" size={20} color="#fff" />
            <Text style={styles.resubmitButtonText}>Resubmit Documents</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (kycStatus === "approved") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <View style={[styles.iconContainer, styles.approvedIcon]}>
            <Ionicons name="checkmark-circle" size={80} color="#4CAF50" />
          </View>
          <Text style={styles.title}>KYC Approved!</Text>
          <Text style={styles.message}>
            Your identity has been verified successfully. Redirecting to dashboard...
          </Text>
          <ActivityIndicator size="large" color="#4CAF50" style={{ marginTop: 20 }} />
        </View>
      </SafeAreaView>
    );
  }

  // Default: pending state
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={[styles.iconContainer, styles.pendingIcon]}>
          <Ionicons name="time" size={80} color="#FF9800" />
        </View>
        <Text style={styles.title}>KYC Under Review</Text>
        <Text style={styles.message}>
          Your documents have been submitted successfully and are currently being reviewed by our team.
        </Text>
        <Text style={styles.submessage}>
          This usually takes 24-48 hours. You will be notified once the review is complete.
        </Text>

        {kycData?.kycSubmittedAt && (
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="calendar" size={20} color="#666" />
              <Text style={styles.infoLabel}>Submitted on:</Text>
              <Text style={styles.infoValue}>
                {new Date(kycData.kycSubmittedAt).toLocaleDateString()}
              </Text>
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.refreshButton} onPress={checkKYCStatus}>
          <Ionicons name="refresh" size={20} color="#373A5A" />
          <Text style={styles.refreshButtonText}>Refresh Status</Text>
        </TouchableOpacity>

        <View style={styles.noteCard}>
          <Ionicons name="information-circle" size={24} color="#2196F3" />
          <Text style={styles.noteText}>
            You will have limited access to the app until your KYC is approved.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#666",
    marginTop: 16,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  iconContainer: {
    marginBottom: 24,
  },
  pendingIcon: {
    opacity: 1,
  },
  approvedIcon: {
    opacity: 1,
  },
  rejectedIcon: {
    opacity: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
    textAlign: "center",
  },
  message: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 12,
    lineHeight: 24,
  },
  submessage: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  infoLabel: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginLeft: 8,
  },
  reasonCard: {
    backgroundColor: "#FFEBEE",
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#FFCDD2",
  },
  reasonLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#D32F2F",
    marginBottom: 8,
  },
  reasonText: {
    fontSize: 14,
    color: "#C62828",
    lineHeight: 20,
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#373A5A",
    minWidth: 200,
  },
  refreshButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#373A5A",
    marginLeft: 8,
  },
  resubmitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    minWidth: 200,
  },
  resubmitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    marginLeft: 8,
  },
  noteCard: {
    flexDirection: "row",
    backgroundColor: "#E3F2FD",
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: "#BBDEFB",
    alignItems: "center",
  },
  noteText: {
    fontSize: 13,
    color: "#1976D2",
    marginLeft: 12,
    flex: 1,
    lineHeight: 18,
  },
});
