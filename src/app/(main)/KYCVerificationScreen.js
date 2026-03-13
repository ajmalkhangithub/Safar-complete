import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/profile";

export default function KYCVerificationScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [cnicFront, setCnicFront] = useState(null);
  const [cnicBack, setCnicBack] = useState(null);
  const [selfie, setSelfie] = useState(null);

  useEffect(() => {
    checkExistingKYCStatus();
  }, []);

  const checkExistingKYCStatus = async () => {
    try {
      const userId = await AsyncStorage.getItem("userId");
      if (!userId) {
        console.log("KYCVerificationScreen - No userId found in storage");
        return;
      }

      console.log("KYCVerificationScreen - Checking status for userId:", userId);
      const response = await axios.get(`${BASE_URL}/${userId}/kyc-status`);
      const kycStatus = response.data.kycStatus;

      console.log("KYCVerificationScreen - Current status:", kycStatus);

      // Only redirect if KYC is truly submitted (pending or approved)
      if (kycStatus === "approved") {
        Alert.alert(
          "KYC Already Approved",
          "Your KYC has already been approved. Redirecting to dashboard...",
          [
            {
              text: "OK",
              onPress: () => {
                router.replace("/(main)/RoleSelectScreen");
              },
            },
          ]
        );
      } else if (kycStatus === "pending") {
        Alert.alert(
          "KYC Under Review",
          "Your KYC is currently under review. Redirecting...",
          [
            {
              text: "OK",
              onPress: () => {
                router.replace("/(main)/KYCPendingScreen");
              },
            },
          ]
        );
      }
      // If rejected or not_submitted, allow user to submit/resubmit
    } catch (error) {
      console.error("Error checking existing KYC status:", error);
      console.error("Error details:", error.response?.data);
    }
  };

  const requestCameraPermission = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Camera permission is required to capture photos."
      );
      return false;
    }
    return true;
  };

  const requestMediaLibraryPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Gallery permission is required to select photos."
      );
      return false;
    }
    return true;
  };

  const pickImage = async (type, useCamera = false) => {
    try {
      let result;

      if (useCamera) {
        const hasPermission = await requestCameraPermission();
        if (!hasPermission) return;

        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.2, // Further reduced quality to prevent MongoDB 16MB limit
          base64: true,
        });
      } else {
        const hasPermission = await requestMediaLibraryPermission();
        if (!hasPermission) return;

        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.2, // Further reduced quality to prevent MongoDB 16MB limit
          base64: true,
        });
      }

      if (!result.canceled && result.assets && result.assets[0]) {
        const base64Data = result.assets[0].base64;
        
        if (!base64Data) {
          Alert.alert("Error", "Failed to process image. Please try again.");
          console.error("No base64 data received from image picker");
          return;
        }

        const imageData = `data:image/jpeg;base64,${base64Data}`;
        const imageSizeMB = imageData.length / (1024 * 1024);
        console.log(`Image ${type} captured, size: ${imageSizeMB.toFixed(2)} MB`);
        
        // Warn if image is too large (MongoDB has 16MB document limit)
        if (imageSizeMB > 3) {
          Alert.alert(
            "Warning",
            "Image size is large. This may cause upload issues. Consider using a different image.",
            [
              { text: "Try Different Image", style: "cancel" },
              { text: "Use Anyway", onPress: () => {
                setImageForType(type, imageData);
              }}
            ]
          );
        } else {
          setImageForType(type, imageData);
        }
      }
    } catch (error) {
      console.error("Image picker error:", error);
      Alert.alert("Error", "Failed to pick image. Please try again.");
    }
  };

  const setImageForType = (type, imageData) => {
    switch (type) {
      case "cnicFront":
        setCnicFront(imageData);
        Alert.alert("Success", "CNIC front uploaded successfully");
        break;
      case "cnicBack":
        setCnicBack(imageData);
        Alert.alert("Success", "CNIC back uploaded successfully");
        break;
      case "selfie":
        setSelfie(imageData);
        Alert.alert("Success", "Selfie uploaded successfully");
        break;
    }
  };

  const showImagePickerOptions = (type, title) => {
    Alert.alert(
      title,
      "Choose an option",
      [
        {
          text: "Take Photo",
          onPress: () => pickImage(type, true),
        },
        {
          text: "Choose from Gallery",
          onPress: () => pickImage(type, false),
        },
        {
          text: "Cancel",
          style: "cancel",
        },
      ],
      { cancelable: true }
    );
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const userId = await AsyncStorage.getItem("userId");

      if (!userId) {
        Alert.alert("Error", "Session expired. Please login again.");
        return;
      }

      console.log("Submitting KYC for user:", userId);
      console.log("Has cnicFront:", !!cnicFront);
      console.log("Has cnicBack:", !!cnicBack);
      console.log("Has selfie:", !!selfie);

      if (!cnicFront || !cnicBack || !selfie) {
        Alert.alert("Error", "Please upload all required documents");
        return;
      }

      const response = await axios.post(`${BASE_URL}/${userId}/kyc`, {
        cnicFront,
        cnicBack,
        selfie,
      });

      Alert.alert(
        "Success",
        "Your KYC documents have been submitted successfully. You will be notified once they are reviewed.",
        [
          {
            text: "OK",
            onPress: () => {
              // Navigate to a pending screen or main app with restricted access
              router.replace("/(main)/KYCPendingScreen");
            },
          },
        ]
      );
    } catch (error) {
      console.error("KYC submission error:", error);
      console.error("Error response:", error.response?.data);
      console.error("Error status:", error.response?.status);
      
      const errorMessage = error.response?.data?.message;
      
      // Handle specific error cases
      if (errorMessage?.includes("already approved")) {
        Alert.alert(
          "KYC Already Approved",
          "Your KYC has already been approved. Redirecting...",
          [
            {
              text: "OK",
              onPress: () => {
                router.replace("/(main)/RoleSelectScreen");
              },
            },
          ]
        );
      } else if (errorMessage?.includes("pending review")) {
        Alert.alert(
          "KYC Already Submitted",
          "Your KYC is already under review. Please wait for admin approval.",
          [
            {
              text: "OK",
              onPress: () => {
                router.replace("/(main)/KYCPendingScreen");
              },
            },
          ]
        );
      } else {
        Alert.alert(
          "Error",
          errorMessage || "Failed to submit KYC documents. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled = !cnicFront || !cnicBack || !selfie || loading;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="shield-checkmark" size={48} color="#373A5A" />
          </View>
          <Text style={styles.title}>KYC Verification</Text>
          <Text style={styles.subtitle}>
            Please submit the following documents to verify your identity
          </Text>
        </View>

        {/* Instructions */}
        <View style={styles.instructionsCard}>
          <Text style={styles.instructionsTitle}>Important Guidelines:</Text>
          <View style={styles.instructionItem}>
            <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
            <Text style={styles.instructionText}>
              Ensure all text is clearly visible
            </Text>
          </View>
          <View style={styles.instructionItem}>
            <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
            <Text style={styles.instructionText}>
              Photos should be well-lit and in focus
            </Text>
          </View>
          <View style={styles.instructionItem}>
            <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
            <Text style={styles.instructionText}>
              Avoid glare or shadows on documents
            </Text>
          </View>
        </View>

        {/* CNIC Front */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. CNIC Front Side</Text>
          <TouchableOpacity
            style={styles.uploadCard}
            onPress={() => showImagePickerOptions("cnicFront", "Upload CNIC Front")}
          >
            {cnicFront ? (
              <View style={styles.imageContainer}>
                <Image source={{ uri: cnicFront }} style={styles.uploadedImage} />
                <View style={styles.imageOverlay}>
                  <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
                </View>
                <TouchableOpacity
                  style={styles.changeButton}
                  onPress={() => showImagePickerOptions("cnicFront", "Change CNIC Front")}
                >
                  <Text style={styles.changeButtonText}>Change</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.uploadPlaceholder}>
                <Ionicons name="camera" size={48} color="#999" />
                <Text style={styles.uploadText}>Tap to upload CNIC front</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* CNIC Back */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. CNIC Back Side</Text>
          <TouchableOpacity
            style={styles.uploadCard}
            onPress={() => showImagePickerOptions("cnicBack", "Upload CNIC Back")}
          >
            {cnicBack ? (
              <View style={styles.imageContainer}>
                <Image source={{ uri: cnicBack }} style={styles.uploadedImage} />
                <View style={styles.imageOverlay}>
                  <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
                </View>
                <TouchableOpacity
                  style={styles.changeButton}
                  onPress={() => showImagePickerOptions("cnicBack", "Change CNIC Back")}
                >
                  <Text style={styles.changeButtonText}>Change</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.uploadPlaceholder}>
                <Ionicons name="camera" size={48} color="#999" />
                <Text style={styles.uploadText}>Tap to upload CNIC back</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Selfie */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Selfie</Text>
          <Text style={styles.sectionSubtitle}>
            Take a clear photo of yourself holding your CNIC
          </Text>
          <TouchableOpacity
            style={styles.uploadCard}
            onPress={() => showImagePickerOptions("selfie", "Take Selfie")}
          >
            {selfie ? (
              <View style={styles.imageContainer}>
                <Image source={{ uri: selfie }} style={styles.uploadedImage} />
                <View style={styles.imageOverlay}>
                  <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
                </View>
                <TouchableOpacity
                  style={styles.changeButton}
                  onPress={() => showImagePickerOptions("selfie", "Change Selfie")}
                >
                  <Text style={styles.changeButtonText}>Change</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.uploadPlaceholder}>
                <Ionicons name="person" size={48} color="#999" />
                <Text style={styles.uploadText}>Tap to take selfie</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, isSubmitDisabled && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitDisabled}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="paper-plane" size={20} color="#fff" />
              <Text style={styles.submitButtonText}>Submit for Verification</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  header: {
    padding: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#E8F5E9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    paddingHorizontal: 20,
  },
  instructionsCard: {
    backgroundColor: "#fff",
    margin: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  instructionItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
    flex: 1,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: "#666",
    marginBottom: 12,
  },
  uploadCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#E5E5E5",
    borderStyle: "dashed",
  },
  uploadPlaceholder: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadText: {
    fontSize: 14,
    color: "#999",
    marginTop: 12,
  },
  imageContainer: {
    position: "relative",
  },
  uploadedImage: {
    width: "100%",
    height: 200,
    resizeMode: "cover",
  },
  imageOverlay: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 24,
  },
  changeButton: {
    position: "absolute",
    bottom: 8,
    left: 8,
    right: 8,
    backgroundColor: "rgba(55, 58, 90, 0.9)",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  changeButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  submitButton: {
    flexDirection: "row",
    backgroundColor: "#373A5A",
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  submitButtonDisabled: {
    backgroundColor: "#CCC",
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    marginLeft: 8,
  },
});
