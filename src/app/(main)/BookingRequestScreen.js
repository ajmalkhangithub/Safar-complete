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
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const BOOKINGS_URL = `${BASE_URL}/bookings`;
const PACKAGES_URL = `${BASE_URL}/packages`;

export default function BookingRequestScreen() {
  const router = useRouter();
  const { userId, packageId, tripId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [packageData, setPackageData] = useState(null);
  const [tripData, setTripData] = useState(null);
  const [travelerData, setTravelerData] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (packageId && tripId) {
      fetchData();
    } else {
      Alert.alert("Error", "Package ID and Trip ID are required");
      router.back();
    }
  }, [packageId, tripId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch package data
      const packageResponse = await axios.get(`${PACKAGES_URL}/${packageId}`);
      setPackageData(packageResponse.data.data);

      // Fetch matching trips to get trip and traveler data
      const tripsResponse = await axios.get(
        `${PACKAGES_URL}/${packageId}/matching-trips`
      );
      
      // Find the specific trip from matching trips
      const matchingTrip = tripsResponse.data.data.trips.find(
        (trip) => (trip._id || trip.id) === tripId
      );

      if (matchingTrip) {
        setTripData(matchingTrip);
        
        // Get traveler data from trip
        if (matchingTrip.userId) {
          const travelerId = matchingTrip.userId._id || matchingTrip.userId;
          try {
            const travelerResponse = await axios.get(
              `${BASE_URL}/profile/${travelerId}`
            );
            setTravelerData(travelerResponse.data.data);
          } catch (e) {
            // If profile endpoint doesn't exist, use basic user info
            setTravelerData({
              name: matchingTrip.userId.name || "Traveler",
              email: matchingTrip.userId.email || "",
              phone: matchingTrip.userId.phone || "",
            });
          }
        }
      }

      // Set default message
      setMessage(
        `Hi! I would like to book your trip for my package delivery. The package is ${packageResponse.data.data?.packageName || "a package"} and I'm offering $${packageResponse.data.data?.compensation || 0} compensation.`
      );
    } catch (error) {
      console.error("Fetch data error:", error);
      Alert.alert("Error", "Failed to load booking details");
    } finally {
      setLoading(false);
    }
  };

  const handleSendBookingRequest = async () => {
    if (!message.trim()) {
      Alert.alert("Error", "Please enter a message");
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(
        `${BOOKINGS_URL}/${userId}/request`,
        {
          packageId,
          tripId,
          message: message.trim(),
        }
      );

      Alert.alert("Success", "Booking request sent successfully!", [
        {
          text: "OK",
          onPress: () => {
            router.replace({
              pathname: "/(main)/BookingStatusScreen",
              params: { userId },
            });
          },
        },
      ]);
    } catch (error) {
      console.error("Send booking request error:", error);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to send booking request"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Booking Request</Text>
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
        <Text style={styles.headerTitle}>Booking Request</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Traveler Profile Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Traveler Profile</Text>
          <View style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={40} color="#fff" />
              </View>
            </View>
            <Text style={styles.profileName}>
              {travelerData?.name || "Traveler"}
            </Text>
            <Text style={styles.profileEmail}>
              {travelerData?.email || "N/A"}
            </Text>
            <Text style={styles.profilePhone}>
              {travelerData?.phone || "N/A"}
            </Text>
            {travelerData?.address && (
              <Text style={styles.profileAddress}>
                {travelerData.address}
              </Text>
            )}
          </View>
        </View>

        {/* Trip Details Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trip Details</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Ionicons name="airplane" size={20} color="#373A5A" />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Trip Name</Text>
                <Text style={styles.detailValue}>
                  {tripData?.tripName || "Traveler Trip"}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons name="location" size={20} color="#373A5A" />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Route</Text>
                <Text style={styles.detailValue}>
                  {tripData?.originAddress?.city || "Origin"} →{" "}
                  {tripData?.destinationAddress?.city || "Destination"}
                </Text>
              </View>
            </View>

            {tripData?.departureDate && (
              <View style={styles.detailRow}>
                <Ionicons name="calendar" size={20} color="#373A5A" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Departure Date</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(tripData.departureDate)}
                  </Text>
                </View>
              </View>
            )}

            {tripData?.travelerRating > 0 && (
              <View style={styles.detailRow}>
                <Ionicons name="star" size={20} color="#FFD700" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Rating</Text>
                  <Text style={styles.detailValue}>
                    {tripData.travelerRating.toFixed(1)} / 5.0
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Package Details Section */}
        {packageData && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Package Details</Text>
            <View style={styles.detailsCard}>
              <View style={styles.detailRow}>
                <Ionicons name="cube" size={20} color="#373A5A" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Package Name</Text>
                  <Text style={styles.detailValue}>
                    {packageData.packageName}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Ionicons name="location" size={20} color="#373A5A" />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Route</Text>
                  <Text style={styles.detailValue}>
                    {packageData.originAddress?.city || "Origin"} →{" "}
                    {packageData.destinationAddress?.city || "Destination"}
                  </Text>
                </View>
              </View>

              {packageData.weight && (
                <View style={styles.detailRow}>
                  <Ionicons name="scale" size={20} color="#373A5A" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Weight</Text>
                    <Text style={styles.detailValue}>
                      {packageData.weight} kg
                    </Text>
                  </View>
                </View>
              )}

              {packageData.compensation && (
                <View style={styles.detailRow}>
                  <Ionicons name="cash" size={20} color="#4CAF50" />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Compensation</Text>
                    <Text style={[styles.detailValue, { color: "#4CAF50" }]}>
                      ${packageData.compensation.toFixed(2)}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Message Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Message to Traveler</Text>
          <TextInput
            style={styles.messageInput}
            placeholder="Enter your message..."
            value={message}
            onChangeText={setMessage}
            multiline
            numberOfLines={6}
            placeholderTextColor="#999"
            textAlignVertical="top"
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.sendButton, submitting && styles.sendButtonDisabled]}
          onPress={handleSendBookingRequest}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="send" size={20} color="#fff" />
              <Text style={styles.sendButtonText}>Send Booking Request</Text>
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
  profileCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#373A5A",
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  profilePhone: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  profileAddress: {
    fontSize: 12,
    color: "#999",
    textAlign: "center",
    marginTop: 8,
  },
  detailsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  detailContent: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: "#000",
    fontWeight: "500",
  },
  messageInput: {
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
  sendButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  sendButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
});
