import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import axios from "axios";
import { useLanguage } from "../../contexts/LanguageContext";

const BASE_URL = "http://192.168.100.8:5000/api";

export default function EditProfileScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { userId } = useLocalSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
  });

  useEffect(() => {
    loadProfileData();
  }, [userId]);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      
      // Get userId from params or AsyncStorage
      let currentUserId = userId;
      if (!currentUserId) {
        const userDataString = await AsyncStorage.getItem('userData');
        if (userDataString) {
          const userData = JSON.parse(userDataString);
          currentUserId = userData.userId;
        }
      }

      if (!currentUserId) {
        Alert.alert("Error", "User ID not found. Please login again.");
        router.back();
        return;
      }

      // Fetch user profile from backend
      const response = await axios.get(`${BASE_URL}/profile/${currentUserId}`);
      const userData = response.data.data;
      
      setProfile({
        fullName: userData.name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        address: userData.address || "",
      });
      
      // Set profile photo if available
      if (userData.profilePhoto) {
        setProfilePhoto(userData.profilePhoto);
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      // Fallback to AsyncStorage if API fails
      try {
        const userDataString = await AsyncStorage.getItem('userData');
        if (userDataString) {
          const userData = JSON.parse(userDataString);
          setProfile({
            fullName: userData.name || "",
            email: userData.email || "",
            phone: userData.phone || "",
            address: userData.address || "",
          });
        }
      } catch (storageError) {
        console.error("Error loading from storage:", storageError);
        Alert.alert("Error", "Failed to load profile data");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChangePhoto = async () => {
    try {
      // Request permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please grant camera roll permissions to change your profile photo."
        );
        return;
      }

      // Show options: Camera or Gallery
      Alert.alert(
        "Change Profile Photo",
        "Choose an option",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Choose from Gallery",
            onPress: async () => {
              try {
                const result = await ImagePicker.launchImageLibraryAsync({
                  mediaTypes: ImagePicker.MediaTypeOptions.Images,
                  allowsEditing: true,
                  aspect: [1, 1],
                  quality: 0.8,
                });

                if (!result.canceled && result.assets[0]) {
                  console.log("Photo selected from gallery:", result.assets[0].uri);
                  setProfilePhoto(result.assets[0].uri);
                }
              } catch (error) {
                console.error("Error picking image:", error);
                Alert.alert("Error", "Failed to pick image");
              }
            },
          },
          {
            text: "Take Photo",
            onPress: async () => {
              try {
                const { status: cameraStatus } =
                  await ImagePicker.requestCameraPermissionsAsync();
                if (cameraStatus !== "granted") {
                  Alert.alert(
                    "Permission Required",
                    "Please grant camera permissions to take a photo."
                  );
                  return;
                }

                const result = await ImagePicker.launchCameraAsync({
                  allowsEditing: true,
                  aspect: [1, 1],
                  quality: 0.8,
                });

                if (!result.canceled && result.assets[0]) {
                  console.log("Photo taken from camera:", result.assets[0].uri);
                  setProfilePhoto(result.assets[0].uri);
                }
              } catch (error) {
                console.error("Error taking photo:", error);
                Alert.alert("Error", "Failed to take photo");
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error("Error in handleChangePhoto:", error);
      Alert.alert("Error", "Failed to open image picker");
    }
  };


  const handleSaveChanges = async () => {
    if (!profile.fullName || !profile.email) {
      Alert.alert(t("error"), t("fullNameAndEmailRequired"));
      return;
    }

    setSaving(true);
    try {
      // Get userId from params or AsyncStorage
      let currentUserId = userId;
      if (!currentUserId) {
        const userDataString = await AsyncStorage.getItem('userData');
        if (userDataString) {
          const userData = JSON.parse(userDataString);
          currentUserId = userData.userId;
        }
      }

      if (!currentUserId) {
        Alert.alert("Error", "User ID not found. Please login again.");
        setSaving(false);
        return;
      }

      // Prepare update data - use FormData for file uploads
      const formData = new FormData();
      formData.append("name", profile.fullName);
      formData.append("phone", profile.phone || "");
      formData.append("address", profile.address || "");
      
      // Handle photo upload
      if (profilePhoto) {
        if (profilePhoto.startsWith("file://") || profilePhoto.startsWith("content://")) {
          // Local file - add to FormData
          const filename = profilePhoto.split("/").pop() || "photo.jpg";
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : `image/jpeg`;
          
          console.log("Uploading photo:", { filename, type, uri: profilePhoto.substring(0, 50) + "..." });
          
          formData.append("profilePhoto", {
            uri: Platform.OS === 'ios' ? profilePhoto.replace('file://', '') : profilePhoto,
            name: filename,
            type: type,
          });
        } else if (profilePhoto.startsWith("data:")) {
          // Already base64 - send as string in FormData
          console.log("Uploading base64 photo (length:", profilePhoto.length, ")");
          formData.append("profilePhoto", profilePhoto);
        }
      }

      // Send FormData
      const response = await axios.put(
        `${BASE_URL}/profile/${currentUserId}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          transformRequest: (data) => {
            return data; // Let axios handle FormData
          },
        }
      );

      // Update AsyncStorage with new data
      const userDataString = await AsyncStorage.getItem('userData');
      if (userDataString) {
        const userData = JSON.parse(userDataString);
        userData.name = profile.fullName;
        userData.phone = profile.phone;
        // Update profile photo if it was returned
        if (response.data?.data?.profilePhoto) {
          userData.profilePhoto = response.data.data.profilePhoto;
          setProfilePhoto(response.data.data.profilePhoto);
        }
        await AsyncStorage.setItem('userData', JSON.stringify(userData));
      }

      Alert.alert(t("success"), t("profileUpdated"), [
        {
          text: t("ok"),
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error saving profile:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to update profile. Please try again.";
      Alert.alert("Error", errorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
          <Text style={styles.loadingText}>Loading profile...</Text>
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
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.avatarSection}>
          {profilePhoto ? (
            <Image source={{ uri: profilePhoto }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatar}>
              <Ionicons name="person" size={40} color="#fff" />
            </View>
          )}
          <TouchableOpacity
            style={styles.changePhotoButton}
            onPress={handleChangePhoto}
          >
            <Text style={styles.changePhotoText}>Change Photo</Text>
          </TouchableOpacity>
          
          {/* Display Name and Email below the photo */}
          {profile.fullName && (
            <View style={styles.userInfoSection}>
              <Text style={styles.userName}>{profile.fullName}</Text>
              {profile.email && (
                <Text style={styles.userEmail}>{profile.email}</Text>
              )}
            </View>
          )}
        </View>

        <View style={styles.formSection}>
          <Text style={styles.label}>{t("fullName")} *</Text>
          <TextInput
            style={styles.input}
            value={profile.fullName}
            onChangeText={(text) => setProfile({ ...profile, fullName: text })}
            placeholder={t("enterFullName")}
            placeholderTextColor="#999"
          />

          <Text style={styles.label}>Email *</Text>
          <TextInput
            style={[styles.input, styles.inputDisabled]}
            value={profile.email}
            editable={false}
            keyboardType="email-address"
            placeholderTextColor="#999"
          />
          <Text style={styles.helperText}>{t("emailCannotBeChanged")}</Text>

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            value={profile.phone}
            onChangeText={(text) => setProfile({ ...profile, phone: text })}
            keyboardType="phone-pad"
            placeholder={t("enterPhoneNumber")}
            placeholderTextColor="#999"
          />

          <Text style={styles.label}>{t("address")}</Text>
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

        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSaveChanges}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>{t("saveChanges")}</Text>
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
  avatarSection: {
    alignItems: "center",
    paddingVertical: 32,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#373A5A",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
    backgroundColor: "#f0f0f0",
  },
  changePhotoButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  changePhotoText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
  },
  userInfoSection: {
    alignItems: "center",
    marginTop: 16,
  },
  userName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  formSection: {
    paddingHorizontal: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: "#000",
    marginBottom: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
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
  },
  saveButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#666",
  },
  inputDisabled: {
    backgroundColor: "#f5f5f5",
    color: "#666",
  },
  helperText: {
    fontSize: 12,
    color: "#999",
    marginTop: -12,
    marginBottom: 16,
    marginLeft: 4,
  },
});
