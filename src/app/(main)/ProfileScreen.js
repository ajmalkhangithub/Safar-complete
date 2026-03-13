import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { useLanguage } from "../../contexts/LanguageContext";

const BASE_URL = "http://192.168.100.8:5000/api";
const ROLE_URL = `${BASE_URL}/role`;

export default function ProfileScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [userRoles, setUserRoles] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [userProfile, setUserProfile] = useState({
    name: "",
    email: "",
    profilePhoto: null,
  });

  // Load data on mount
  useEffect(() => {
    loadUserData();
  }, []);

  // Refresh data when screen comes into focus (after returning from EditProfileScreen)
  useFocusEffect(
    React.useCallback(() => {
      loadUserData();
    }, [])
  );

  const loadUserData = async () => {
    try {
      const userDataString = await AsyncStorage.getItem('userData');
      if (userDataString) {
        const userData = JSON.parse(userDataString);
        setUserId(userData.userId);
        
        // Fetch user profile from backend
        if (userData.userId) {
          try {
            const profileResponse = await axios.get(`${BASE_URL}/profile/${userData.userId}`);
            const profileData = profileResponse.data.data;
            
            setUserProfile({
              name: profileData.name || userData.name || "",
              email: profileData.email || userData.email || "",
              profilePhoto: profileData.profilePhoto || null,
            });
            
            // Update AsyncStorage with latest data
            userData.name = profileData.name || userData.name;
            userData.email = profileData.email || userData.email;
            userData.profilePhoto = profileData.profilePhoto || userData.profilePhoto;
            userData.language = profileData.language || userData.language || 'en';
            await AsyncStorage.setItem('userData', JSON.stringify(userData));
            
            // Update app language if changed
            if (profileData.language) {
              await AsyncStorage.setItem('appLanguage', profileData.language);
            }
          } catch (error) {
            console.error("Error fetching profile:", error);
            // Fallback to AsyncStorage
            setUserProfile({
              name: userData.name || "",
              email: userData.email || "",
              profilePhoto: userData.profilePhoto || null,
            });
          }
          
          // Fetch user roles
          try {
            const response = await axios.get(`${ROLE_URL}/${userData.userId}`);
            setUserRoles(response.data.data);
          } catch (error) {
            console.error("Error fetching user roles:", error);
          }
        }
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchRole = async (newRole) => {
    if (!userId) return;
    
    try {
      await axios.patch(`${ROLE_URL}/${userId}/switch`, { role: newRole });
      // Refresh roles
      const response = await axios.get(`${ROLE_URL}/${userId}`);
      setUserRoles(response.data.data);
      
      // Update AsyncStorage
      const userDataString = await AsyncStorage.getItem('userData');
      if (userDataString) {
        const userData = JSON.parse(userDataString);
        userData.role = newRole;
        await AsyncStorage.setItem('userData', JSON.stringify(userData));
      }
      
      Alert.alert("Success", `Switched to ${newRole} role`);
      
      // Navigate to appropriate dashboard
      if (newRole === "sender") {
        router.replace({
          pathname: "/(main)/SenderDashboardScreen",
          params: { userId },
        });
      } else if (newRole === "traveler") {
        router.replace({
          pathname: "/(main)/TravelerDashboardScreen",
          params: { userId },
        });
      }
    } catch (error) {
      console.error("Switch role error:", error);
      Alert.alert("Error", "Failed to switch role");
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              // Clear AsyncStorage
              await AsyncStorage.removeItem('userData');
              await AsyncStorage.removeItem('userToken');
              
              // Navigate to welcome/login screen
              router.replace({
                pathname: "/",
              });
            } catch (error) {
              console.error("Logout error:", error);
              // Even if there's an error, try to navigate to login
              router.replace({
                pathname: "/",
              });
            }
          },
        },
      ]
    );
  };

  const menuItems = [
    { icon: "person-outline", title: t("editProfile"), screen: "/(main)/EditProfileScreen" },
    { icon: "notifications-outline", title: "Notification Settings", screen: "/(main)/NotificationSettingsScreen" },
    { icon: "location-outline", title: t("myAddress"), screen: "/(main)/MyAddressScreen" },
    { icon: "language-outline", title: t("language"), screen: "/(main)/LanguageScreen" },
    { icon: "help-circle-outline", title: "Help Center", screen: "/(main)/HelpCenterScreen" },
    { icon: "document-text-outline", title: "Terms of Service", screen: "/(main)/TermsOfServiceScreen" },
    { icon: "shield-checkmark-outline", title: "Privacy Policy", screen: "/(main)/PrivacyPolicyScreen" },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("profile")}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            {userProfile.profilePhoto ? (
              <Image 
                source={{ uri: userProfile.profilePhoto }} 
                style={styles.avatarImage} 
              />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={40} color="#fff" />
              </View>
            )}
            <TouchableOpacity 
              style={styles.editAvatarButton}
              onPress={() => {
                if (userId) {
                  router.push({
                    pathname: "/(main)/EditProfileScreen",
                    params: { userId },
                  });
                }
              }}
            >
              <Ionicons name="camera" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.userName}>
            {userProfile.name || "User"}
          </Text>
          <Text style={styles.userEmail}>
            {userProfile.email || ""}
          </Text>
        </View>

        {/* Role Toggle Section - Only show if user has multiple roles */}
        {userRoles && userRoles.isDualRole && (
          <View style={styles.roleToggleSection}>
            <Text style={styles.roleToggleLabel}>Switch Role</Text>
            <View style={styles.roleToggleButtons}>
              <TouchableOpacity
                style={[
                  styles.roleToggleButton,
                  userRoles.activeRole === "sender" && styles.roleToggleButtonActive,
                ]}
                onPress={() => handleSwitchRole("sender")}
              >
                <Ionicons
                  name="cube"
                  size={20}
                  color={userRoles.activeRole === "sender" ? "#fff" : "#666"}
                />
                <Text
                  style={[
                    styles.roleToggleButtonText,
                    userRoles.activeRole === "sender" && styles.roleToggleButtonTextActive,
                  ]}
                >
                  Sender
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.roleToggleButton,
                  userRoles.activeRole === "traveler" && styles.roleToggleButtonActive,
                ]}
                onPress={() => handleSwitchRole("traveler")}
              >
                <Ionicons
                  name="airplane"
                  size={20}
                  color={userRoles.activeRole === "traveler" ? "#fff" : "#666"}
                />
                <Text
                  style={[
                    styles.roleToggleButtonText,
                    userRoles.activeRole === "traveler" && styles.roleToggleButtonTextActive,
                  ]}
                >
                  Traveler
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.addRoleButton}
              onPress={() => {
                const missingRole = userRoles.roles.includes("sender") ? "traveler" : "sender";
                router.push({
                  pathname: "/(main)/ProfileSetupScreen",
                  params: { role: missingRole },
                });
              }}
            >
              <Ionicons name="add-circle-outline" size={20} color="#373A5A" />
              <Text style={styles.addRoleText}>Add {userRoles.roles.includes("sender") ? "Traveler" : "Sender"} Role</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Add Role Option - Show if user has only one role */}
        {userRoles && !userRoles.isDualRole && (
          <View style={styles.roleToggleSection}>
            <TouchableOpacity
              style={styles.addRoleButton}
              onPress={() => {
                const missingRole = userRoles.roles.includes("sender") ? "traveler" : "sender";
                router.push({
                  pathname: "/(main)/ProfileSetupScreen",
                  params: { role: missingRole },
                });
              }}
            >
              <Ionicons name="add-circle-outline" size={20} color="#373A5A" />
              <Text style={styles.addRoleText}>
                Add {userRoles.roles.includes("sender") ? "Traveler" : "Sender"} Role
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.menuSection}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={() => {
                if (item.screen === "/(main)/EditProfileScreen" && userId) {
                  router.push({
                    pathname: item.screen,
                    params: { userId },
                  });
                } else {
                  router.push(item.screen);
                }
              }}
            >
              <View style={styles.menuLeft}>
                <Ionicons name={item.icon} size={24} color="#373A5A" />
                <Text style={styles.menuTitle}>{item.title}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.logoutSection}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#F44336" />
            <Text style={styles.logoutText}>{t("logout")}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  profileSection: {
    alignItems: "center",
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#373A5A",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#f0f0f0",
  },
  editAvatarButton: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#373A5A",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  userName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
  },
  userEmail: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  menuSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuTitle: {
    fontSize: 16,
    color: "#000",
    marginLeft: 16,
  },
  logoutSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 8,
    paddingVertical: 16,
  },
  logoutText: {
    fontSize: 16,
    color: "#F44336",
    fontWeight: "600",
    marginLeft: 8,
  },
  roleToggleSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  roleToggleLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  roleToggleButtons: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  roleToggleButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: "transparent",
  },
  roleToggleButtonActive: {
    backgroundColor: "#373A5A",
    borderColor: "#373A5A",
  },
  roleToggleButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  roleToggleButtonTextActive: {
    color: "#fff",
  },
  addRoleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E3F2FD",
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
  },
  addRoleText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#373A5A",
  },
});
