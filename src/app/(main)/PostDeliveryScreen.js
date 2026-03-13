import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const POST_DELIVERY_URL = `${BASE_URL}/post-delivery`;

export default function PostDeliveryScreen() {
  const router = useRouter();
  const { userId, bookingId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deliveryData, setDeliveryData] = useState(null);
  const [proofPhoto, setProofPhoto] = useState(null);
  const [proofSignature, setProofSignature] = useState(null);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");

  useEffect(() => {
    if (bookingId) {
      fetchDeliveryData();
    }
  }, [bookingId]);

  const fetchDeliveryData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${POST_DELIVERY_URL}/booking/${bookingId}?userId=${userId}`
      );
      setDeliveryData(response.data.data);

      // If review already exists, populate the form
      if (response.data.data.review) {
        const review = response.data.data.review;
        setRating(review.rating);
        setReviewText(review.reviewText || "");
        if (review.proofOfDelivery?.photo) {
          setProofPhoto(review.proofOfDelivery.photo);
        }
        if (review.proofOfDelivery?.signature) {
          setProofSignature(review.proofOfDelivery.signature);
        }
      }
    } catch (error) {
      console.error("Fetch delivery data error:", error);
      Alert.alert("Error", "Failed to load delivery data");
    } finally {
      setLoading(false);
    }
  };

  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera roll permissions");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setProofPhoto(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera permissions");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setProofPhoto(result.assets[0].uri);
    }
  };

  const handlePickSignature = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera roll permissions");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setProofSignature(result.assets[0].uri);
    }
  };

  const handleTakeSignature = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera permissions");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setProofSignature(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert("Error", "Please provide a rating");
      return;
    }

    if (!proofPhoto && !proofSignature) {
      Alert.alert(
        "Warning",
        "Please upload at least a photo or signature as proof of delivery",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Submit Anyway",
            onPress: () => submitReview(),
          },
        ]
      );
      return;
    }

    submitReview();
  };

  const submitReview = async () => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("bookingId", bookingId);
      formData.append("rating", rating.toString());
      formData.append("reviewText", reviewText);

      if (proofPhoto) {
        formData.append("proofPhoto", {
          uri: proofPhoto,
          type: "image/jpeg",
          name: "proof_photo.jpg",
        });
      }

      if (proofSignature) {
        formData.append("proofSignature", {
          uri: proofSignature,
          type: "image/jpeg",
          name: "proof_signature.jpg",
        });
      }

      await axios.post(`${POST_DELIVERY_URL}/${userId}/submit`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      Alert.alert("Success", "Review submitted successfully!", [
        {
          text: "OK",
          onPress: () => {
            router.back();
          },
        },
      ]);
    } catch (error) {
      console.error("Submit review error:", error);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to submit review"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = () => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => setRating(star)}
            style={styles.starButton}
          >
            <Ionicons
              name={star <= rating ? "star" : "star-outline"}
              size={40}
              color={star <= rating ? "#FFD700" : "#ccc"}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Post-Delivery</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Post-Delivery</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Package Info */}
        {deliveryData?.package && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Package Delivered</Text>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Package Name</Text>
              <Text style={styles.infoValue}>
                {deliveryData.package.packageName}
              </Text>
              <Text style={styles.infoLabel}>Tracking Number</Text>
              <Text style={styles.infoValue}>
                {deliveryData.package.trackingNumber}
              </Text>
            </View>
          </View>
        )}

        {/* Traveler Info */}
        {deliveryData?.traveler && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Traveler</Text>
            <View style={styles.infoCard}>
              <Text style={styles.infoValue}>
                {deliveryData.traveler.name}
              </Text>
              <Text style={styles.infoLabel}>{deliveryData.traveler.email}</Text>
              <Text style={styles.infoLabel}>{deliveryData.traveler.phone}</Text>
            </View>
          </View>
        )}

        {/* Proof of Delivery Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Proof of Delivery</Text>

          {/* Photo Upload */}
          <View style={styles.uploadSection}>
            <Text style={styles.uploadLabel}>Delivery Photo *</Text>
            {proofPhoto ? (
              <View style={styles.imageContainer}>
                <Image source={{ uri: proofPhoto }} style={styles.uploadedImage} />
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => setProofPhoto(null)}
                >
                  <Ionicons name="close-circle" size={24} color="#F44336" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.uploadButtons}>
                <TouchableOpacity
                  style={styles.uploadButton}
                  onPress={handleTakePhoto}
                >
                  <Ionicons name="camera" size={24} color="#373A5A" />
                  <Text style={styles.uploadButtonText}>Take Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.uploadButton}
                  onPress={handlePickPhoto}
                >
                  <Ionicons name="image" size={24} color="#373A5A" />
                  <Text style={styles.uploadButtonText}>Choose Photo</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Signature Upload */}
          <View style={styles.uploadSection}>
            <Text style={styles.uploadLabel}>Signature (Optional)</Text>
            {proofSignature ? (
              <View style={styles.imageContainer}>
                <Image
                  source={{ uri: proofSignature }}
                  style={styles.uploadedImage}
                />
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => setProofSignature(null)}
                >
                  <Ionicons name="close-circle" size={24} color="#F44336" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.uploadButtons}>
                <TouchableOpacity
                  style={styles.uploadButton}
                  onPress={handleTakeSignature}
                >
                  <Ionicons name="camera" size={24} color="#373A5A" />
                  <Text style={styles.uploadButtonText}>Take Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.uploadButton}
                  onPress={handlePickSignature}
                >
                  <Ionicons name="image" size={24} color="#373A5A" />
                  <Text style={styles.uploadButtonText}>Choose Photo</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Review Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rate & Review Traveler</Text>

          {/* Rating Stars */}
          <View style={styles.ratingSection}>
            <Text style={styles.ratingLabel}>Rating *</Text>
            {renderStars()}
            {rating > 0 && (
              <Text style={styles.ratingText}>
                {rating} out of 5 stars
              </Text>
            )}
          </View>

          {/* Review Text */}
          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>Write a Review (Optional)</Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="Share your experience with this traveler..."
              value={reviewText}
              onChangeText={setReviewText}
              multiline
              numberOfLines={6}
              placeholderTextColor="#999"
              textAlignVertical="top"
            />
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.submitButtonText}>Submit Review</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoLabel: {
    fontSize: 12,
    color: "#999",
    marginTop: 8,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  uploadSection: {
    marginBottom: 20,
  },
  uploadLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  uploadButtons: {
    flexDirection: "row",
    gap: 12,
  },
  uploadButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  imageContainer: {
    position: "relative",
    width: "100%",
    height: 200,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  uploadedImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  removeButton: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 12,
  },
  ratingSection: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  ratingLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  starsContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  starButton: {
    padding: 4,
  },
  ratingText: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
  },
  reviewSection: {
    marginTop: 8,
  },
  reviewLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  reviewInput: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    color: "#000",
    minHeight: 120,
    textAlignVertical: "top",
    borderWidth: 1,
    borderColor: "#e0e0e0",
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
    borderTopColor: "#e0e0e0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
});
