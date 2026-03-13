import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/bookings";

export default function BookingStatusScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [bookingRequests, setBookingRequests] = useState([]);

  useEffect(() => {
    if (userId) {
      fetchBookingRequests();
    }
  }, [userId, selectedStatus]);

  const fetchBookingRequests = async () => {
    try {
      setLoading(true);
      const params = selectedStatus !== "all" ? `?status=${selectedStatus}` : "";
      const response = await axios.get(`${BASE_URL}/sender/${userId}${params}`);
      setBookingRequests(response.data.data);
    } catch (error) {
      console.error("Fetch booking requests error:", error);
      Alert.alert("Error", "Failed to load booking requests");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookingRequests();
  };

  const handleCancelRequest = async (bookingId) => {
    Alert.alert(
      "Cancel Booking",
      "Are you sure you want to cancel this booking request?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          onPress: async () => {
            try {
              await axios.patch(`${BASE_URL}/${bookingId}/cancel`, { userId });
              fetchBookingRequests();
              Alert.alert("Success", "Booking request cancelled");
            } catch (error) {
              Alert.alert("Error", "Failed to cancel booking request");
            }
          },
        },
      ]
    );
  };

  const handleProceedToPayment = (bookingRequest) => {
    if (bookingRequest.status === "accepted") {
      router.push({
        pathname: "/(main)/PaymentScreen",
        params: {
          userId,
          bookingId: bookingRequest._id || bookingRequest.id,
          amount: bookingRequest.paymentAmount || bookingRequest.packageId?.compensation || 0,
        },
      });
    }
  };

  const getStatusColor = (status) => {
    const colorMap = {
      pending: "#FFA500",
      accepted: "#4CAF50",
      rejected: "#F44336",
      cancelled: "#999",
    };
    return colorMap[status] || "#666";
  };

  const getStatusIcon = (status) => {
    const iconMap = {
      pending: "time-outline",
      accepted: "checkmark-circle",
      rejected: "close-circle",
      cancelled: "ban",
    };
    return iconMap[status] || "help-circle";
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

  const filteredRequests = bookingRequests.filter((request) => {
    if (selectedStatus === "all") return true;
    return request.status === selectedStatus;
  });

  if (loading && bookingRequests.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Booking Status</Text>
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
        <Text style={styles.headerTitle}>Booking Status</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Status Filter Tabs */}
      <View style={styles.statusTabs}>
        {["all", "pending", "accepted", "rejected"].map((status) => (
          <TouchableOpacity
            key={status}
            style={[
              styles.statusTab,
              selectedStatus === status && styles.statusTabActive,
            ]}
            onPress={() => setSelectedStatus(status)}
          >
            <Text
              style={[
                styles.statusTabText,
                selectedStatus === status && styles.statusTabTextActive,
              ]}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredRequests.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={64} color="#ccc" />
            <Text style={styles.emptyStateText}>No booking requests found</Text>
            <Text style={styles.emptyStateSubtext}>
              {selectedStatus === "all"
                ? "You haven't sent any booking requests yet"
                : `No ${selectedStatus} booking requests`}
            </Text>
          </View>
        ) : (
          filteredRequests.map((request, index) => (
            <View key={request._id || request.id || index} style={styles.bookingCard}>
              {/* Status Header */}
              <View style={styles.bookingHeader}>
                <View style={styles.statusRow}>
                  <Ionicons
                    name={getStatusIcon(request.status)}
                    size={20}
                    color={getStatusColor(request.status)}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(request.status) },
                    ]}
                  >
                    {request.status.charAt(0).toUpperCase() +
                      request.status.slice(1)}
                  </Text>
                </View>
                <Text style={styles.requestDate}>
                  {formatDate(request.requestedAt || request.createdAt)}
                </Text>
              </View>

              {/* Package Info */}
              {request.packageId && (
                <View style={styles.infoSection}>
                  <Text style={styles.infoLabel}>Package</Text>
                  <Text style={styles.infoValue}>
                    {request.packageId.packageName || "Package"}
                  </Text>
                  <View style={styles.locationRow}>
                    <Ionicons name="location" size={14} color="#666" />
                    <Text style={styles.locationText}>
                      {request.packageId.originAddress?.city || "Origin"} →{" "}
                      {request.packageId.destinationAddress?.city ||
                        "Destination"}
                    </Text>
                  </View>
                  {request.packageId.compensation && (
                    <Text style={styles.compensationText}>
                      Compensation: ${request.packageId.compensation.toFixed(2)}
                    </Text>
                  )}
                </View>
              )}

              {/* Trip Info */}
              {request.tripId && (
                <View style={styles.infoSection}>
                  <Text style={styles.infoLabel}>Traveler Trip</Text>
                  <Text style={styles.infoValue}>
                    {request.tripId.tripName || "Trip"}
                  </Text>
                  <View style={styles.locationRow}>
                    <Ionicons name="airplane" size={14} color="#666" />
                    <Text style={styles.locationText}>
                      {request.tripId.originAddress?.city || "Origin"} →{" "}
                      {request.tripId.destinationAddress?.city || "Destination"}
                    </Text>
                  </View>
                  {request.tripId.departureDate && (
                    <Text style={styles.dateText}>
                      Departure: {formatDate(request.tripId.departureDate)}
                    </Text>
                  )}
                </View>
              )}

              {/* Traveler Info */}
              {request.travelerId && (
                <View style={styles.infoSection}>
                  <Text style={styles.infoLabel}>Traveler</Text>
                  <Text style={styles.infoValue}>
                    {request.travelerId.name || "Traveler"}
                  </Text>
                  <Text style={styles.travelerContact}>
                    {request.travelerId.email || ""}
                  </Text>
                </View>
              )}

              {/* Message */}
              {request.message && (
                <View style={styles.messageSection}>
                  <Text style={styles.messageLabel}>Your Message</Text>
                  <Text style={styles.messageText}>{request.message}</Text>
                </View>
              )}

              {/* Response Date */}
              {request.respondedAt && (
                <Text style={styles.responseDate}>
                  Responded: {formatDate(request.respondedAt)}
                </Text>
              )}

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                {request.status === "pending" && (
                  <TouchableOpacity
                    style={[styles.actionButton, styles.cancelButton]}
                    onPress={() => handleCancelRequest(request._id || request.id)}
                  >
                    <Ionicons name="close" size={16} color="#F44336" />
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                )}

                {request.status === "accepted" && (
                  <TouchableOpacity
                    style={[styles.actionButton, styles.paymentButton]}
                    onPress={() => handleProceedToPayment(request)}
                  >
                    <Ionicons name="card" size={16} color="#fff" />
                    <Text style={styles.paymentButtonText}>
                      Proceed to Payment
                    </Text>
                  </TouchableOpacity>
                )}

                {request.status === "accepted" && 
                 request.packageId?.status === "delivered" && (
                  <TouchableOpacity
                    style={[styles.actionButton, styles.reviewButton]}
                    onPress={() =>
                      router.push({
                        pathname: "/(main)/PostDeliveryScreen",
                        params: {
                          userId,
                          bookingId: request._id || request.id,
                        },
                      })
                    }
                  >
                    <Ionicons name="star" size={16} color="#fff" />
                    <Text style={styles.reviewButtonText}>
                      Leave Review
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.actionButton, styles.viewButton]}
                  onPress={() =>
                    router.push({
                      pathname: "/(main)/DeliveryTrackingScreen",
                      params: {
                        userId,
                        packageId: request.packageId?._id || request.packageId,
                        bookingId: request._id || request.id,
                      },
                    })
                  }
                >
                  <Text style={styles.viewButtonText}>Track Delivery</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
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
  statusTabs: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  statusTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  statusTabActive: {
    borderBottomColor: "#373A5A",
  },
  statusTabText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  statusTabTextActive: {
    color: "#373A5A",
    fontWeight: "700",
  },
  bookingCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bookingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  requestDate: {
    fontSize: 12,
    color: "#999",
  },
  infoSection: {
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  locationText: {
    fontSize: 14,
    color: "#666",
  },
  compensationText: {
    fontSize: 14,
    color: "#4CAF50",
    fontWeight: "600",
    marginTop: 4,
  },
  dateText: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  travelerContact: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  messageSection: {
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  messageLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: "#000",
    lineHeight: 20,
  },
  responseDate: {
    fontSize: 12,
    color: "#999",
    marginTop: 8,
    fontStyle: "italic",
  },
  actionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  cancelButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#F44336",
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#F44336",
  },
  paymentButton: {
    backgroundColor: "#4CAF50",
  },
  paymentButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  reviewButton: {
    backgroundColor: "#FFA500",
  },
  reviewButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  viewButton: {
    backgroundColor: "#f5f5f5",
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
    textAlign: "center",
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: "#999",
    marginTop: 8,
    textAlign: "center",
  },
});
