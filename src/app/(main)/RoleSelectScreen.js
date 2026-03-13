import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import styles from "../../styles/RoleSelectStyles";

const BASE_URL = "http://192.168.100.8:5000/api";

export default function RoleSelectScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userRoles, setUserRoles] = useState(null);
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userDataString = await AsyncStorage.getItem('userData');
      if (userDataString) {
        const parsedData = JSON.parse(userDataString);
        setUserData(parsedData);
        const { userId } = parsedData;

        if (userId) {
          // Fetch user roles from backend
          try {
            const rolesResponse = await axios.get(`${BASE_URL}/role/${userId}`);
            setUserRoles(rolesResponse.data.data);
          } catch (error) {
            console.error("Error fetching roles:", error);
          }
        } else {
          // No userId - redirect to login
          router.replace("/(auth)/LoginScreen");
        }
      } else {
        // No user data - redirect to login
        router.replace("/(auth)/LoginScreen");
      }
    } catch (error) {
      console.error("Error loading user data:", error);
      router.replace("/(auth)/LoginScreen");
    } finally {
      setLoading(false);
    }
  };

  const handleRoleSelect = async (selectedRole) => {
    try {
      const { userId } = userData;

      // Check if user has this role
      const hasRole = userRoles?.roles?.includes(selectedRole);

      if (!hasRole) {
        // User doesn't have this role - go to profile setup
        router.replace({
          pathname: "/(main)/ProfileSetupScreen",
          params: { role: selectedRole },
        });
        return;
      }

      // User has this role - check KYC status before allowing dashboard access
      try {
        // Fetch user profile to get KYC status
        const profileResponse = await axios.get(`${BASE_URL}/profile/${userId}`);
        const kycStatus = profileResponse.data.data.kycStatus || 'not_submitted';

        console.log("User KYC Status:", kycStatus);

        // Switch active role via API
        await axios.patch(`${BASE_URL}/role/${userId}/switch`, {
          role: selectedRole,
        });

        // Update AsyncStorage
        const updatedUserData = {
          ...userData,
          role: selectedRole,
          activeRole: selectedRole,
          kycStatus: kycStatus,
        };
        await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));

        // Check KYC status and navigate accordingly
        if (kycStatus === 'not_submitted') {
          // KYC not submitted - redirect to verification
          router.replace("/(main)/KYCVerificationScreen");
        } else if (kycStatus === 'pending') {
          // KYC pending - redirect to pending screen
          router.replace("/(main)/KYCPendingScreen");
        } else if (kycStatus === 'rejected') {
          // KYC rejected - redirect to pending screen (which handles rejection)
          router.replace("/(main)/KYCPendingScreen");
        } else if (kycStatus === 'approved') {
          // KYC approved - navigate to appropriate dashboard
          if (userRoles.isDualRole) {
            router.replace({
              pathname: "/(main)/CombinedDashboardScreen",
              params: { userId },
            });
          } else if (selectedRole === "sender") {
            router.replace({
              pathname: "/(main)/SenderDashboardScreen",
              params: { userId },
            });
          } else if (selectedRole === "traveler") {
            router.replace({
              pathname: "/(main)/TravelerDashboardScreen",
              params: { userId },
            });
          }
        } else {
          // Unknown status - default to KYC verification
          router.replace("/(main)/KYCVerificationScreen");
        }
      } catch (error) {
        console.error("Error checking KYC status or switching role:", error);
        // On error, redirect to KYC verification to be safe
        router.replace("/(main)/KYCVerificationScreen");
      }
    } catch (error) {
      console.error("Error handling role selection:", error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }


  const hasSenderRole = userRoles?.roles?.includes("sender");
  const hasTravelerRole = userRoles?.roles?.includes("traveler");
  const isDualRole = userRoles?.isDualRole;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Select Your Role</Text>
          <Text style={styles.subtitle}>
            {isDualRole 
              ? "Choose which role you want to use" 
              : "Select a role to continue"}
          </Text>
        </View>

        {/* Role Cards */}
        <View style={styles.rolesContainer}>
          {/* Sender Role Card */}
          <TouchableOpacity
            style={[
              styles.roleCard,
              hasSenderRole && styles.roleCardActive,
            ]}
            onPress={() => handleRoleSelect("sender")}
          >
            <View style={styles.roleCardHeader}>
              <View style={[
                styles.roleIconContainer,
                hasSenderRole && styles.roleIconContainerActive,
              ]}>
                <Ionicons 
                  name="cube" 
                  size={32} 
                  color={hasSenderRole ? "#fff" : "#373A5A"} 
                />
              </View>
              {hasSenderRole && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Active</Text>
                </View>
              )}
            </View>
            <Text style={styles.roleTitle}>Sender/Receiver</Text>
            <Text style={styles.roleDescription}>
              Send packages and receive deliveries through travelers
            </Text>
            {hasSenderRole ? (
              <View style={styles.roleStatus}>
                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                <Text style={styles.roleStatusText}>Profile Complete</Text>
              </View>
            ) : (
              <View style={styles.roleStatus}>
                <Ionicons name="add-circle-outline" size={16} color="#666" />
                <Text style={styles.roleStatusText}>Set up profile</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Traveler Role Card */}
          <TouchableOpacity
            style={[
              styles.roleCard,
              hasTravelerRole && styles.roleCardActive,
            ]}
            onPress={() => handleRoleSelect("traveler")}
          >
            <View style={styles.roleCardHeader}>
              <View style={[
                styles.roleIconContainer,
                hasTravelerRole && styles.roleIconContainerActive,
              ]}>
                <Ionicons 
                  name="airplane" 
                  size={32} 
                  color={hasTravelerRole ? "#fff" : "#373A5A"} 
                />
              </View>
              {hasTravelerRole && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Active</Text>
                </View>
              )}
            </View>
            <Text style={styles.roleTitle}>Traveler</Text>
            <Text style={styles.roleDescription}>
              Travel and earn by delivering packages for senders
            </Text>
            {hasTravelerRole ? (
              <View style={styles.roleStatus}>
                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                <Text style={styles.roleStatusText}>Profile Complete</Text>
              </View>
            ) : (
              <View style={styles.roleStatus}>
                <Ionicons name="add-circle-outline" size={16} color="#666" />
                <Text style={styles.roleStatusText}>Set up profile</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Info Section */}
        {isDualRole && (
          <View style={styles.infoContainer}>
            <Ionicons name="information-circle" size={20} color="#373A5A" />
            <Text style={styles.infoText}>
              You can switch between roles anytime from your profile
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
