import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { role } = useLocalSearchParams(); // "traveler" or "sender"
  
  const [loading, setLoading] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);

  // Check if profile is already complete on mount and when screen is focused
  useEffect(() => {
    checkProfileStatus();
  }, []);

  // Also check when screen comes into focus (e.g., after returning from OTP/Email verification)
  useFocusEffect(
    React.useCallback(() => {
      checkProfileStatus();
    }, [role])
  );

  const checkProfileStatus = async () => {
    try {
      const userDataString = await AsyncStorage.getItem('userData');
      if (!userDataString) {
        setCheckingProfile(false);
        return;
      }

      const userData = JSON.parse(userDataString);
      const { userId, profileComplete, role: userRole } = userData;

      if (!userId) {
        setCheckingProfile(false);
        return;
      }

      // Check profile status from backend API (more reliable than AsyncStorage)
      try {
        const profileResponse = await axios.get(`${BASE_URL}/profile/${userId}`);
        const profileData = profileResponse.data?.data;
        
        // If profile is complete, check if user has this role already
        if (profileData?.profileComplete) {
          // Check user roles from API
          try {
            const rolesResponse = await axios.get(`${BASE_URL}/role/${userId}`);
            const rolesData = rolesResponse.data.data;
            
            // If user already has this role, redirect away from setup immediately
            if (rolesData.roles && rolesData.roles.includes(role)) {
              // User already has this role - redirect to appropriate dashboard
              if (rolesData.isDualRole) {
                router.replace({
                  pathname: "/(main)/CombinedDashboardScreen",
                  params: { userId },
                });
              } else if (role === "sender") {
                router.replace({
                  pathname: "/(main)/SenderDashboardScreen",
                  params: { userId },
                });
              } else if (role === "traveler") {
                router.replace({
                  pathname: "/(main)/TravelerDashboardScreen",
                  params: { userId },
                });
              }
              return;
            }
          } catch (rolesError) {
            console.error("Error checking roles:", rolesError);
            // If role check fails, fall back to simple check
            if (userRole && userRole === role && profileComplete) {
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
          }
        }
      } catch (profileError) {
        console.error("Error checking profile:", profileError);
        // Fallback to AsyncStorage check if API fails
        if (profileComplete && userRole && userRole === role) {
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
      }
    } catch (error) {
      console.error("Error checking profile status:", error);
    } finally {
      setCheckingProfile(false);
    }
  };
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [idDocument, setIdDocument] = useState(null);
  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
  });
  
  const [verificationStatus, setVerificationStatus] = useState({
    idUploaded: false,
    phoneVerified: false,
    emailVerified: false,
  });

  // Check profile status when screen is focused (after returning from OTP/Email verification)
  useFocusEffect(
    React.useCallback(() => {
      // Re-check profile status when screen comes into focus
      // This prevents showing setup screen if user completed profile in another session
      checkProfileStatus();
    }, [role])
  );

  // Request permissions for image picker
  const requestImagePermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Please grant camera roll permissions to upload photos.");
      return false;
    }
    return true;
  };

  // Upload profile photo
  const handleUploadPhoto = async () => {
    const hasPermission = await requestImagePermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setProfilePhoto(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick image");
    }
  };

  // Upload ID/Passport
  const handleUploadID = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setIdDocument(result.assets[0]);
        setVerificationStatus({ ...verificationStatus, idUploaded: true });
        Alert.alert("Success", "ID document uploaded successfully");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick document");
    }
  };

  // Initiate phone verification
  const handlePhoneVerification = async () => {
    if (!profile.phone) {
      Alert.alert("Error", "Please enter your phone number first");
      return;
    }

    if (!profile.email) {
      Alert.alert("Error", "Please enter your email first (needed to find your account)");
      return;
    }

    if (!profile.fullName) {
      Alert.alert("Error", "Please enter your full name first");
      return;
    }

    setLoading(true);
    try {
      // Call your backend API to send OTP
      const response = await axios.post(`${BASE_URL}/auth/send-otp`, {
        phone: profile.phone,
        email: profile.email,
      });

      // Check if already verified
      if (response.data?.data?.phoneVerified) {
        setVerificationStatus({ ...verificationStatus, phoneVerified: true });
        Alert.alert("Success", "Phone is already verified");
        setLoading(false);
        return;
      }

      Alert.alert(
        "OTP Sent",
        "Please check your email for the verification code (OTP is sent via email)",
        [
          {
            text: "OK",
            onPress: () => {
              // Navigate to OTP screen or show OTP input
              router.push({
                pathname: "/(auth)/OtpScreen",
                params: {
                  phone: profile.phone,
                  email: profile.email,
                  userId: response.data?.data?.userId,
                  returnTo: "/(main)/ProfileSetupScreen",
                },
              });
            },
          },
        ]
      );
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Failed to send OTP";
      
      // If user not found, guide them to register first
      if (errorMessage.includes("not found") || errorMessage.includes("register")) {
        Alert.alert(
          "Account Not Found",
          "You need to register first before verifying your phone. Would you like to register now?",
          [
            {
              text: "Cancel",
              style: "cancel",
            },
            {
              text: "Register",
              onPress: () => {
                router.push({
                  pathname: "/(auth)/RegisterScreen",
                });
              },
            },
          ]
        );
      } else {
        Alert.alert("Error", errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  // Initiate email verification
  const handleEmailVerification = async () => {
    if (!profile.email) {
      Alert.alert("Error", "Please enter your email first");
      return;
    }

    if (!profile.fullName) {
      Alert.alert("Error", "Please enter your full name first");
      return;
    }

    setLoading(true);
    try {
      // Call your backend API to send verification email
      const response = await axios.post(`${BASE_URL}/auth/send-verification-email`, {
        email: profile.email,
      });

      // Check if already verified
      if (response.data?.data?.emailVerified) {
        setVerificationStatus({ ...verificationStatus, emailVerified: true });
        Alert.alert("Success", "Email is already verified");
        setLoading(false);
        return;
      }

      Alert.alert(
        "Verification Email Sent",
        "Please check your email for the verification link",
        [
          {
            text: "OK",
            onPress: () => {
              router.push({
                pathname: "/(main)/InboxScreen",
                params: {
                  email: profile.email,
                  userId: response.data?.data?.userId,
                  token: response.data?.data?.verificationLink?.split("/").pop(),
                  returnTo: "/(main)/ProfileSetupScreen",
                },
              });
            },
          },
        ]
      );
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Failed to send verification email";
      
      // If user not found, guide them to register first
      if (errorMessage.includes("not found") || errorMessage.includes("register")) {
        Alert.alert(
          "Account Not Found",
          "You need to register first before verifying your email. Would you like to register now?",
          [
            {
              text: "Cancel",
              style: "cancel",
            },
            {
              text: "Register",
              onPress: () => {
                router.push({
                  pathname: "/(auth)/RegisterScreen",
                });
              },
            },
          ]
        );
      } else {
        Alert.alert("Error", errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  // Save profile and continue
  const handleSaveAndContinue = async () => {
    if (!profile.fullName || !profile.email || !profile.phone) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      // Get userId from AsyncStorage if available
      const userDataString = await AsyncStorage.getItem('userData');
      let existingUserId = null;
      if (userDataString) {
        const existingUserData = JSON.parse(userDataString);
        existingUserId = existingUserData.userId;
      }

      // For now, send as JSON (file uploads can be added later)
      const profileData = {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        address: profile.address || "",
        role: role || "sender",
      };

      // Note: File uploads (profilePhoto, idDocument) will be handled in a future update
      // For now, we'll save the profile information without files

      console.log("Saving profile with data:", profileData);
      const response = await axios.post(`${BASE_URL}/profile/setup`, profileData, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      console.log("Profile setup response:", response.data);

      if (!response.data?.data?.userId) {
        Alert.alert("Error", "Profile creation failed: No user ID returned");
        setLoading(false);
        return;
      }

      const userId = response.data.data.userId;

      // Check if user now has multiple roles
      try {
        const rolesResponse = await axios.get(`${BASE_URL}/role/${userId}`);
        const rolesData = rolesResponse.data.data;
        
        console.log("User roles data:", rolesData);
        
        // Store user data in AsyncStorage
        const userData = {
          userId: userId,
          email: profile.email,
          name: profile.fullName,
          phone: profile.phone,
          role: rolesData.activeRole || role || "sender",
          roles: rolesData.roles || [],
          profileComplete: true,
          language: response.data.data.language || 'en',
        };
        await AsyncStorage.setItem('userData', JSON.stringify(userData));
        // Also store userId separately for easy access
        await AsyncStorage.setItem('userId', userId);
        
        console.log("ProfileSetupScreen - Stored userId in AsyncStorage:", userId);
        console.log("ProfileSetupScreen - KYC Status from response:", response.data.data.kycStatus);
        
        // Also set app language
        if (response.data.data.language) {
          await AsyncStorage.setItem('appLanguage', response.data.data.language);
        }

        // Check KYC status before navigation
        let kycStatus = response.data.data.kycStatus || 'not_submitted';
        
        // Show success message
        Alert.alert(
          "Success",
          `Profile ${response.data.data.userId ? 'created' : 'updated'} successfully!`,
          [
            {
              text: "OK",
              onPress: () => {
                // Check KYC status and navigate accordingly
                if (kycStatus === 'not_submitted') {
                  // Redirect to KYC verification
                  router.replace("/(main)/KYCVerificationScreen");
                } else if (kycStatus === 'pending') {
                  // Redirect to KYC pending screen
                  router.replace("/(main)/KYCPendingScreen");
                } else if (kycStatus === 'approved') {
                  // Navigate based on roles
                  if (rolesData.isDualRole) {
                    router.replace({
                      pathname: "/(main)/CombinedDashboardScreen",
                      params: { userId },
                    });
                  } else if (role === "traveler") {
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
                } else if (kycStatus === 'rejected') {
                  // Redirect to KYC pending screen (which handles rejection)
                  router.replace("/(main)/KYCPendingScreen");
                }
              },
            },
          ]
        );
      } catch (rolesError) {
        console.error("Error fetching roles:", rolesError);
        // Fallback if roles check fails
        const userData = {
          userId: userId,
          email: profile.email,
          name: profile.fullName,
          phone: profile.phone,
          role: role || "sender",
          profileComplete: true,
        };
        await AsyncStorage.setItem('userData', JSON.stringify(userData));
        // Also store userId separately
        await AsyncStorage.setItem('userId', userId);
        
        console.log("ProfileSetupScreen (fallback) - Stored userId:", userId);

        // Check KYC status before navigation
        let kycStatus = response.data.data.kycStatus || 'not_submitted';

        Alert.alert(
          "Success",
          "Profile saved successfully!",
          [
            {
              text: "OK",
              onPress: () => {
                // Check KYC status and navigate accordingly
                if (kycStatus === 'not_submitted') {
                  // Redirect to KYC verification
                  router.replace("/(main)/KYCVerificationScreen");
                } else if (kycStatus === 'pending') {
                  // Redirect to KYC pending screen
                  router.replace("/(main)/KYCPendingScreen");
                } else if (kycStatus === 'approved') {
                  // Navigate based on role
                  if (role === "traveler") {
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
                } else if (kycStatus === 'rejected') {
                  // Redirect to KYC pending screen (which handles rejection)
                  router.replace("/(main)/KYCPendingScreen");
                }
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error("Profile setup error:", error);
      console.error("Error response:", error.response?.data);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to save profile. Please try again.";
      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Calculate verification progress
  const verificationProgress = () => {
    let completed = 0;
    if (verificationStatus.idUploaded) completed++;
    if (verificationStatus.phoneVerified) completed++;
    if (verificationStatus.emailVerified) completed++;
    return (completed / 3) * 100;
  };

  // Show loading while checking profile status
  if (checkingProfile) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { justifyContent: 'center' }]}>
          <Text style={styles.headerTitle}>Loading...</Text>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#373A5A" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile Setup & Verification</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
        {/* Profile Photo Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile Photo</Text>
          <View style={styles.photoContainer}>
            {profilePhoto ? (
              <Image source={{ uri: profilePhoto }} style={styles.profileImage} />
            ) : (
              <View style={styles.placeholderImage}>
                <Ionicons name="person" size={50} color="#999" />
              </View>
            )}
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handleUploadPhoto}
            >
              <Ionicons name="camera" size={20} color="#373A5A" />
              <Text style={styles.uploadButtonText}>Upload Photo</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Contact Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          
          <Text style={styles.label}>Full Name *</Text>
          <TextInput
            style={styles.input}
            value={profile.fullName}
            onChangeText={(text) => setProfile({ ...profile, fullName: text })}
            placeholder="Enter your full name"
            placeholderTextColor="#999"
          />

          <Text style={styles.label}>Email *</Text>
          <TextInput
            style={styles.input}
            value={profile.email}
            onChangeText={(text) => setProfile({ ...profile, email: text })}
            keyboardType="email-address"
            placeholder="Enter your email"
            placeholderTextColor="#999"
          />

          <Text style={styles.label}>Phone Number *</Text>
          <TextInput
            style={styles.input}
            value={profile.phone}
            onChangeText={(text) => setProfile({ ...profile, phone: text })}
            keyboardType="phone-pad"
            placeholder="Enter your phone number"
            placeholderTextColor="#999"
          />

          <Text style={styles.label}>Address</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={profile.address}
            onChangeText={(text) => setProfile({ ...profile, address: text })}
            multiline
            numberOfLines={3}
            placeholder="Enter your address"
            placeholderTextColor="#999"
          />
        </View>

        {/* Verification Progress Section */}
        <View style={styles.section}>
          <View style={styles.verificationHeader}>
            <Text style={styles.sectionTitle}>Verification Progress</Text>
            <Text style={styles.progressText}>
              {Math.round(verificationProgress())}% Complete
            </Text>
          </View>
          
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                { width: `${verificationProgress()}%` },
              ]}
            />
          </View>

          <View style={styles.verificationItems}>
            <View style={styles.verificationItem}>
              <Ionicons
                name={verificationStatus.idUploaded ? "checkmark-circle" : "ellipse-outline"}
                size={24}
                color={verificationStatus.idUploaded ? "#4CAF50" : "#999"}
              />
              <Text
                style={[
                  styles.verificationText,
                  verificationStatus.idUploaded && styles.verificationTextCompleted,
                ]}
              >
                ID/Passport Upload
              </Text>
            </View>

            <View style={styles.verificationItem}>
              <Ionicons
                name={verificationStatus.phoneVerified ? "checkmark-circle" : "ellipse-outline"}
                size={24}
                color={verificationStatus.phoneVerified ? "#4CAF50" : "#999"}
              />
              <Text
                style={[
                  styles.verificationText,
                  verificationStatus.phoneVerified && styles.verificationTextCompleted,
                ]}
              >
                Phone Verification
              </Text>
            </View>

            <View style={styles.verificationItem}>
              <Ionicons
                name={verificationStatus.emailVerified ? "checkmark-circle" : "ellipse-outline"}
                size={24}
                color={verificationStatus.emailVerified ? "#4CAF50" : "#999"}
              />
              <Text
                style={[
                  styles.verificationText,
                  verificationStatus.emailVerified && styles.verificationTextCompleted,
                ]}
              >
                Email Verification
              </Text>
            </View>
          </View>
        </View>

        {/* ID/Passport Upload Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upload ID/Passport</Text>
          <TouchableOpacity
            style={[
              styles.uploadDocumentButton,
              verificationStatus.idUploaded && styles.uploadDocumentButtonCompleted,
            ]}
            onPress={handleUploadID}
          >
            <Ionicons
              name={verificationStatus.idUploaded ? "checkmark-circle" : "document-attach"}
              size={24}
              color={verificationStatus.idUploaded ? "#4CAF50" : "#373A5A"}
            />
            <Text
              style={[
                styles.uploadDocumentText,
                verificationStatus.idUploaded && styles.uploadDocumentTextCompleted,
              ]}
            >
              {verificationStatus.idUploaded
                ? "ID Document Uploaded"
                : "Upload ID/Passport Document"}
            </Text>
          </TouchableOpacity>
          {idDocument && (
            <Text style={styles.documentName}>{idDocument.name}</Text>
          )}
        </View>

        {/* Verification Actions Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Initiate Verification</Text>
          
          <TouchableOpacity
            style={[
              styles.verificationButton,
              verificationStatus.phoneVerified && styles.verificationButtonCompleted,
            ]}
            onPress={handlePhoneVerification}
            disabled={verificationStatus.phoneVerified || loading}
          >
            <Ionicons
              name={verificationStatus.phoneVerified ? "checkmark-circle" : "call-outline"}
              size={20}
              color={verificationStatus.phoneVerified ? "#4CAF50" : "#373A5A"}
            />
            <Text
              style={[
                styles.verificationButtonText,
                verificationStatus.phoneVerified && styles.verificationButtonTextCompleted,
              ]}
            >
              {verificationStatus.phoneVerified
                ? "Phone Verified"
                : "Verify Phone (OTP)"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.verificationButton,
              verificationStatus.emailVerified && styles.verificationButtonCompleted,
            ]}
            onPress={handleEmailVerification}
            disabled={verificationStatus.emailVerified || loading}
          >
            <Ionicons
              name={verificationStatus.emailVerified ? "checkmark-circle" : "mail-outline"}
              size={20}
              color={verificationStatus.emailVerified ? "#4CAF50" : "#373A5A"}
            />
            <Text
              style={[
                styles.verificationButtonText,
                verificationStatus.emailVerified && styles.verificationButtonTextCompleted,
              ]}
            >
              {verificationStatus.emailVerified
                ? "Email Verified"
                : "Verify Email (Link)"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Ratings Section (Placeholder) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ratings</Text>
          <View style={styles.ratingsPlaceholder}>
            <Ionicons name="star-outline" size={40} color="#ddd" />
            <Text style={styles.ratingsPlaceholderText}>
              No ratings yet. Ratings will appear here after you complete your first transaction.
            </Text>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Save & Continue Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSaveAndContinue}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.saveButtonText}>Save & Continue</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      </View>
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
  scrollView: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  photoContainer: {
    alignItems: "center",
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 16,
  },
  placeholderImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  uploadButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: "#000",
    marginBottom: 8,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  verificationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  progressText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: "#f0f0f0",
    borderRadius: 4,
    marginBottom: 16,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#4CAF50",
    borderRadius: 4,
  },
  verificationItems: {
    gap: 12,
  },
  verificationItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  verificationText: {
    fontSize: 14,
    color: "#666",
  },
  verificationTextCompleted: {
    color: "#4CAF50",
    fontWeight: "600",
  },
  uploadDocumentButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f0f0",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 12,
    borderWidth: 2,
    borderColor: "#ddd",
    borderStyle: "dashed",
  },
  uploadDocumentButtonCompleted: {
    backgroundColor: "#E8F5E9",
    borderColor: "#4CAF50",
    borderStyle: "solid",
  },
  uploadDocumentText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  uploadDocumentTextCompleted: {
    color: "#4CAF50",
  },
  documentName: {
    fontSize: 12,
    color: "#666",
    marginTop: 8,
    fontStyle: "italic",
  },
  verificationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f0f0",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 12,
    marginBottom: 12,
  },
  verificationButtonCompleted: {
    backgroundColor: "#E8F5E9",
  },
  verificationButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  verificationButtonTextCompleted: {
    color: "#4CAF50",
  },
  ratingsPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
  },
  ratingsPlaceholderText: {
    fontSize: 12,
    color: "#999",
    textAlign: "center",
    marginTop: 12,
    paddingHorizontal: 20,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});
