import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useLanguage } from "../../contexts/LanguageContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import styles from "../../styles/HomeStyles";
import BottomTabs from "../../component/atoms/BottomTabs"

export default function HomeScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkProfileCompletion();
  }, []);

  const checkProfileCompletion = async () => {
    try {
      const userDataString = await AsyncStorage.getItem('userData');
      if (userDataString) {
        const userData = JSON.parse(userDataString);
        const { userId, profileComplete, role } = userData;

        // If profile is complete, check KYC status and roles
        if (profileComplete && role) {
          try {
            // Fetch user profile to get KYC status
            const profileResponse = await axios.get(
              `http://192.168.100.8:5000/api/profile/${userId}`
            );
            const kycStatus = profileResponse.data.data.kycStatus || 'not_submitted';
            
            console.log("HomeScreen - KYC Status:", kycStatus);

            // Check KYC status before allowing dashboard access
            if (kycStatus === 'not_submitted') {
              // KYC not submitted - redirect to verification
              router.replace("/(main)/KYCVerificationScreen");
              return;
            } else if (kycStatus === 'pending') {
              // KYC pending - redirect to pending screen
              router.replace("/(main)/KYCPendingScreen");
              return;
            } else if (kycStatus === 'rejected') {
              // KYC rejected - redirect to pending screen (which handles rejection)
              router.replace("/(main)/KYCPendingScreen");
              return;
            } else if (kycStatus !== 'approved') {
              // Unknown status - redirect to KYC verification
              router.replace("/(main)/KYCVerificationScreen");
              return;
            }

            // KYC is approved - check for dual role
            const rolesResponse = await axios.get(
              `http://192.168.100.8:5000/api/role/${userId}`
            );
            const rolesData = rolesResponse.data.data;
            
            if (rolesData.isDualRole) {
              // User has both roles - go to combined dashboard
              router.replace({
                pathname: "/(main)/CombinedDashboardScreen",
                params: { userId },
              });
              return;
            } else {
              // Single role - go to appropriate dashboard
              if (role === "sender") {
                router.replace({
                  pathname: "/(main)/SenderDashboardScreen",
                  params: { userId },
                });
                return;
              } else if (role === "traveler") {
                router.replace({
                  pathname: "/(main)/TravelerDashboardScreen",
                  params: { userId },
                });
                return;
              }
            }
          } catch (error) {
            console.error("Error checking KYC status or roles:", error);
            // On error, redirect to KYC verification to be safe
            router.replace("/(main)/KYCVerificationScreen");
            return;
          }
        }
      }
    } catch (error) {
      console.error("Error checking profile:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#373A5A" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      {/* Menu Icon */}
      <View style={styles.menuIconContainer}>
        <Ionicons name="menu" size={32} color="black" />
      </View>

      {/* Home Title */}
      <Text style={styles.title}>{t("home")}</Text>

      {/* Card */}
      <View style={styles.card}>
        <Text style={styles.selectRole}>SELECT ROLE</Text>

        <View style={{ flexDirection: "row", gap: 20 }}>
          <TouchableOpacity 
            style={styles.btn}
            onPress={() => router.push({
              pathname: "/(main)/ProfileSetupScreen",
              params: { role: "traveler" }
            })}
          >
            <Text style={styles.btnText}>{t("traveler")}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.btn}
            onPress={() => router.push({
              pathname: "/(main)/ProfileSetupScreen",
              params: { role: "sender" }
            })}
          >
            <Text style={styles.btnText}>{t("senderReceiver")}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Tabs */}
      <BottomTabs />
    </SafeAreaView>
  );
}
