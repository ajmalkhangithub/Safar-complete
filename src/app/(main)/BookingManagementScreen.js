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
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const BOOKINGS_URL = `${BASE_URL}/bookings`;

export default function BookingManagementScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("pending");
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(null);
  const [showEarnings, setShowEarnings] = useState(false);

  useEffect(() => {
    if (userId) {
      fetchBookings();
      fetchStats();
    }
  }, [userId, selectedStatus]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = selectedStatus !== "all" ? `?status=${selectedStatus}` : "";
      const response = await axios.get(
        `${BOOKINGS_URL}/traveler/${userId}/manage${params}`
      );
      setBookings(response.data.data);
    } catch (error) {
      console.error("Fetch bookings error:", error);
      Alert.alert("Error", "Failed to load booking requests");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(
        `${BOOKINGS_URL}/traveler/${userId}/stats`
      );
      setStats(response.data.data);
    } catch (error) {
      console.error("Fetch stats error:", error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
    fetchStats();
  };

  const handleAcceptBooking = async (bookingId) => {
    Alert.alert(
      "Accept Booking",
      "Are you sure you want to accept this booking request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept",
          onPress: async () => {
            try {
              await axios.patch(`${BOOKINGS_URL}/${bookingId}/accept`, {
                userId,
              });
              Alert.alert("Success", "Booking request accepted!", [
                {
                  text: "OK",
                  onPress: () => {
                    fetchBookings();
                    fetchStats();
                    router.push({
                      pathname: "/(main)/BookingConfirmationScreen",
                      params: {
                        userId,
                        bookingId,
                      },
                    });
                  },
                },
              ]);
            } catch (error) {
              console.error("Accept booking error:", error);
              Alert.alert(
                "Error",
                error.response?.data?.message || "Failed to accept booking"
              );
            }
          },
        },
      ]
    );
  };

  const handleRejectBooking = async (bookingId) => {
    Alert.alert(
      "Reject Booking",
      "Are you sure you want to reject this booking request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            try {
              await axios.patch(`${BOOKINGS_URL}/${bookingId}/reject`, {
                userId,
              });
              Alert.alert("Success", "Booking request rejected");
              fetchBookings();
              fetchStats();
            } catch (error) {
              console.error("Reject booking error:", error);
              Alert.alert("Error", "Failed to reject booking");
            }
          },
        },
      ]
    );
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

  const formatDateTime = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredBookings = bookings.filter((booking) => {
    if (selectedStatus === "all") return true;
    return booking.status === selectedStatus;
  });

  if (loading && bookings.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Booking Management</Text>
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
        <Text style={styles.headerTitle}>Booking Management</Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/(main)/WalletScreen",
                    params: { userId },
                  })
                }
              >
                <Ionicons name="cash-outline" size={24} color="#4CAF50" />
              </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: "#FFF3E0" }]}>
            <Text style={[styles.statValue, { color: "#FFA500" }]}>
              {stats.pending}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: "#E8F5E9" }]}>
            <Text style={[styles.statValue, { color: "#4CAF50" }]}>
              {stats.accepted}
            </Text>
            <Text style={styles.statLabel}>Accepted</Text>
          </View>
        </View>
      )}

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
        {filteredBookings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={64} color="#ccc" />
            <Text style={styles.emptyStateText}>No booking requests found</Text>
            <Text style={styles.emptyStateSubtext}>
              {selectedStatus === "all"
                ? "You haven't received any booking requests yet"
                : `No ${selectedStatus} booking requests`}
            </Text>
          </View>
        ) : (
          filteredBookings.map((booking, index) => (
            <View key={booking._id || index} style={styles.bookingCard}>
              {/* Status Header */}
              <View style={styles.bookingHeader}>
                <View style={styles.statusRow}>
                  <Ionicons
                    name={getStatusIcon(booking.status)}
                    size={20}
                    color={getStatusColor(booking.status)}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(booking.status) },
                    ]}
                  >
                    {booking.status.charAt(0).toUpperCase() +
                      booking.status.slice(1)}
                  </Text>
                </View>
                <Text style={styles.requestDate}>
                  {formatDate(booking.requestedAt || booking.createdAt)}
                </Text>
              </View>

              {/* Package Info */}
              {booking.packageId && (
                <View style={styles.infoSection}>
                  <Text style={styles.infoLabel}>Package</Text>
                  <Text style={styles.infoValue}>
                    {booking.packageId.packageName || "Package"}
                  </Text>
                  <View style={styles.locationRow}>
                    <Ionicons name="location" size={14} color="#666" />
                    <Text style={styles.locationText}>
                      {booking.packageId.originAddress?.city || "Origin"} →{" "}
                      {booking.packageId.destinationAddress?.city ||
                        "Destination"}
                    </Text>
                  </View>
                  {booking.packageId.weight && (
                    <Text style={styles.packageDetail}>
                      Weight: {booking.packageId.weight} kg
                    </Text>
                  )}
                  {booking.packageId.packageType && (
                    <Text style={styles.packageDetail}>
                      Type: {booking.packageId.packageType}
                    </Text>
                  )}
                </View>
              )}

              {/* Sender Info */}
              {booking.senderId && (
                <View style={styles.infoSection}>
                  <Text style={styles.infoLabel}>Sender</Text>
                  <Text style={styles.infoValue}>
                    {booking.senderId.name || "Sender"}
                  </Text>
                  <Text style={styles.senderContact}>
                    {booking.senderId.email || ""}
                  </Text>
                  <Text style={styles.senderContact}>
                    {booking.senderId.phone || ""}
                  </Text>
                </View>
              )}

              {/* Trip Info */}
              {booking.tripId && (
                <View style={styles.infoSection}>
                  <Text style={styles.infoLabel}>Your Trip</Text>
                  <Text style={styles.infoValue}>
                    {booking.tripId.tripName || "Trip"}
                  </Text>
                  <View style={styles.locationRow}>
                    <Ionicons name="airplane" size={14} color="#666" />
                    <Text style={styles.locationText}>
                      {booking.tripId.originAddress?.city || "Origin"} →{" "}
                      {booking.tripId.destinationAddress?.city || "Destination"}
                    </Text>
                  </View>
                  {booking.tripId.departureDate && (
                    <Text style={styles.dateText}>
                      Departure: {formatDate(booking.tripId.departureDate)}
                    </Text>
                  )}
                </View>
              )}

              {/* Compensation */}
              {booking.paymentAmount && (
                <View style={styles.compensationSection}>
                  <Text style={styles.compensationLabel}>Compensation</Text>
                  <Text style={styles.compensationAmount}>
                    ${booking.paymentAmount.toFixed(2)}
                  </Text>
                  {booking.paymentStatus && (
                    <Text
                      style={[
                        styles.paymentStatus,
                        {
                          color:
                            booking.paymentStatus === "paid"
                              ? "#4CAF50"
                              : "#FFA500",
                        },
                      ]}
                    >
                      Payment: {booking.paymentStatus}
                    </Text>
                  )}
                </View>
              )}

              {/* Message */}
              {booking.message && (
                <View style={styles.messageSection}>
                  <Text style={styles.messageLabel}>Message from Sender</Text>
                  <Text style={styles.messageText}>{booking.message}</Text>
                </View>
              )}

              {/* Response Date */}
              {booking.respondedAt && (
                <Text style={styles.responseDate}>
                  Responded: {formatDateTime(booking.respondedAt)}
                </Text>
              )}

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                {booking.status === "pending" && (
                  <>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.rejectButton]}
                      onPress={() => handleRejectBooking(booking._id || booking.id)}
                    >
                      <Ionicons name="close" size={16} color="#F44336" />
                      <Text style={styles.rejectButtonText}>Reject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.acceptButton]}
                      onPress={() => handleAcceptBooking(booking._id || booking.id)}
                    >
                      <Ionicons name="checkmark" size={16} color="#fff" />
                      <Text style={styles.acceptButtonText}>Accept</Text>
                    </TouchableOpacity>
                  </>
                )}

                {booking.status === "accepted" && (
                  <TouchableOpacity
                    style={[styles.actionButton, styles.viewButton]}
                    onPress={() =>
                      router.push({
                        pathname: "/(main)/BookingConfirmationScreen",
                        params: {
                          userId,
                          bookingId: booking._id || booking.id,
                        },
                      })
                    }
                  >
                    <Ionicons name="eye" size={16} color="#373A5A" />
                    <Text style={styles.viewButtonText}>View Confirmation</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.actionButton, styles.detailsButton]}
                  onPress={() =>
                    router.push({
                      pathname: "/(main)/DeliveryStatusManagementScreen",
                      params: {
                        userId,
                        packageId: booking.packageId?._id || booking.packageId,
                        bookingId: booking._id || booking.id,
                      },
                    })
                  }
                >
                  <Text style={styles.detailsButtonText}>Manage Delivery</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Earnings Modal */}
      <Modal
        visible={showEarnings}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEarnings(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Earnings & Payout Status</Text>
              <TouchableOpacity onPress={() => setShowEarnings(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {stats && stats.earnings && (
                <View style={styles.earningsSection}>
                  <View style={styles.earningsCard}>
                    <Text style={styles.earningsLabel}>Total Earnings</Text>
                    <Text style={styles.earningsValue}>
                      ${stats.earnings.total}
                    </Text>
                  </View>
                  <View style={styles.earningsCard}>
                    <Text style={styles.earningsLabel}>Paid</Text>
                    <Text style={[styles.earningsValue, { color: "#4CAF50" }]}>
                      ${stats.earnings.paid}
                    </Text>
                  </View>
                  <View style={styles.earningsCard}>
                    <Text style={styles.earningsLabel}>Pending</Text>
                    <Text style={[styles.earningsValue, { color: "#FFA500" }]}>
                      ${stats.earnings.pending}
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.statsBreakdown}>
                <Text style={styles.breakdownTitle}>Booking Statistics</Text>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Total Bookings:</Text>
                  <Text style={styles.breakdownValue}>{stats?.total || 0}</Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Accepted:</Text>
                  <Text style={[styles.breakdownValue, { color: "#4CAF50" }]}>
                    {stats?.accepted || 0}
                  </Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Pending:</Text>
                  <Text style={[styles.breakdownValue, { color: "#FFA500" }]}>
                    {stats?.pending || 0}
                  </Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Rejected:</Text>
                  <Text style={[styles.breakdownValue, { color: "#F44336" }]}>
                    {stats?.rejected || 0}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.payoutHistoryButton}
                onPress={() => {
                  setShowEarnings(false);
                  router.push({
                    pathname: "/(main)/PayoutHistoryScreen",
                    params: { userId },
                  });
                }}
              >
                <Text style={styles.payoutHistoryButtonText}>
                  View Payout History
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  statsContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    backgroundColor: "#fff",
  },
  statCard: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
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
  packageDetail: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  senderContact: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  dateText: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  compensationSection: {
    backgroundColor: "#E8F5E9",
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  compensationLabel: {
    fontSize: 12,
    color: "#666",
  },
  compensationAmount: {
    fontSize: 20,
    fontWeight: "700",
    color: "#4CAF50",
  },
  paymentStatus: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "capitalize",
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
  rejectButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#F44336",
  },
  rejectButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#F44336",
  },
  acceptButton: {
    backgroundColor: "#4CAF50",
  },
  acceptButtonText: {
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
  detailsButton: {
    backgroundColor: "#E3F2FD",
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2196F3",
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  earningsSection: {
    padding: 20,
    gap: 12,
  },
  earningsCard: {
    backgroundColor: "#f5f5f5",
    borderRadius: 12,
    padding: 16,
  },
  earningsLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  earningsValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
  },
  statsBreakdown: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  breakdownLabel: {
    fontSize: 14,
    color: "#666",
  },
  breakdownValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  payoutHistoryButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    margin: 20,
  },
  payoutHistoryButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
});
