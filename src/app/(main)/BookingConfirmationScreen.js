import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const BOOKINGS_URL = `${BASE_URL}/bookings`;

export default function BookingConfirmationScreen() {
  const router = useRouter();
  const { userId, bookingId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    if (bookingId) {
      fetchBookingDetails();
    }
  }, [bookingId]);

  const fetchBookingDetails = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BOOKINGS_URL}/${bookingId}`);
      setBooking(response.data.data);
    } catch (error) {
      console.error("Fetch booking details error:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "long",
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

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Booking Confirmation</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
        </View>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Booking Confirmation</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>Booking not found</Text>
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
        <Text style={styles.headerTitle}>Booking Confirmation</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Success Banner */}
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={64} color="#4CAF50" />
          <Text style={styles.successTitle}>Booking Confirmed!</Text>
          <Text style={styles.successSubtitle}>
            You have accepted this booking request
          </Text>
        </View>

        {/* Booking Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking Details</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Booking ID</Text>
              <Text style={styles.detailValue}>
                {booking._id?.toString().slice(-8) || "N/A"}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>Accepted</Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Confirmed On</Text>
              <Text style={styles.detailValue}>
                {formatDateTime(booking.respondedAt || booking.updatedAt)}
              </Text>
            </View>
          </View>
        </View>

        {/* Package Information */}
        {booking.packageId && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Package Information</Text>
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>
                {booking.packageId.packageName}
              </Text>
              <View style={styles.infoRow}>
                <Ionicons name="location" size={16} color="#666" />
                <Text style={styles.infoText}>
                  {booking.packageId.originAddress?.city || "Origin"} →{" "}
                  {booking.packageId.destinationAddress?.city || "Destination"}
                </Text>
              </View>
              {booking.packageId.weight && (
                <View style={styles.infoRow}>
                  <Ionicons name="scale" size={16} color="#666" />
                  <Text style={styles.infoText}>
                    Weight: {booking.packageId.weight} kg
                  </Text>
                </View>
              )}
              {booking.packageId.packageType && (
                <View style={styles.infoRow}>
                  <Ionicons name="cube" size={16} color="#666" />
                  <Text style={styles.infoText}>
                    Type: {booking.packageId.packageType}
                  </Text>
                </View>
              )}
              {booking.packageId.photos && booking.packageId.photos.length > 0 && (
                <View style={styles.photosContainer}>
                  {booking.packageId.photos.slice(0, 3).map((photo, index) => (
                    <Image
                      key={index}
                      source={{ uri: photo }}
                      style={styles.photoThumbnail}
                    />
                  ))}
                </View>
              )}
            </View>
          </View>
        )}

        {/* Sender Information */}
        {booking.senderId && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sender Information</Text>
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>{booking.senderId.name}</Text>
              <View style={styles.infoRow}>
                <Ionicons name="mail" size={16} color="#666" />
                <Text style={styles.infoText}>{booking.senderId.email}</Text>
              </View>
              {booking.senderId.phone && (
                <View style={styles.infoRow}>
                  <Ionicons name="call" size={16} color="#666" />
                  <Text style={styles.infoText}>{booking.senderId.phone}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Trip Information */}
        {booking.tripId && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Trip</Text>
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>
                {booking.tripId.tripName}
              </Text>
              <View style={styles.infoRow}>
                <Ionicons name="airplane" size={16} color="#666" />
                <Text style={styles.infoText}>
                  {booking.tripId.originAddress?.city || "Origin"} →{" "}
                  {booking.tripId.destinationAddress?.city || "Destination"}
                </Text>
              </View>
              {booking.tripId.departureDate && (
                <View style={styles.infoRow}>
                  <Ionicons name="calendar" size={16} color="#666" />
                  <Text style={styles.infoText}>
                    Departure: {formatDate(booking.tripId.departureDate)}
                  </Text>
                </View>
              )}
              {booking.tripId.arrivalDate && (
                <View style={styles.infoRow}>
                  <Ionicons name="calendar" size={16} color="#666" />
                  <Text style={styles.infoText}>
                    Arrival: {formatDate(booking.tripId.arrivalDate)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Payment Information */}
        {booking.paymentAmount && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Information</Text>
            <View style={styles.paymentCard}>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Compensation</Text>
                <Text style={styles.paymentAmount}>
                  ${booking.paymentAmount.toFixed(2)}
                </Text>
              </View>
              {booking.paymentStatus && (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>Payment Status</Text>
                  <View
                    style={[
                      styles.paymentStatusBadge,
                      {
                        backgroundColor:
                          booking.paymentStatus === "paid"
                            ? "#E8F5E9"
                            : "#FFF3E0",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.paymentStatusText,
                        {
                          color:
                            booking.paymentStatus === "paid"
                              ? "#4CAF50"
                              : "#FFA500",
                        },
                      ]}
                    >
                      {booking.paymentStatus.charAt(0).toUpperCase() +
                        booking.paymentStatus.slice(1)}
                    </Text>
                  </View>
                </View>
              )}
              {booking.paidAt && (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>Paid On</Text>
                  <Text style={styles.paymentDate}>
                    {formatDateTime(booking.paidAt)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Message */}
        {booking.message && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Message from Sender</Text>
            <View style={styles.messageCard}>
              <Text style={styles.messageText}>{booking.message}</Text>
            </View>
          </View>
        )}

        {/* Next Steps */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Next Steps</Text>
          <View style={styles.stepsCard}>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.stepText}>
                Wait for the sender to proceed with payment
              </Text>
            </View>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepText}>
                Pick up the package at the origin location
              </Text>
            </View>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.stepText}>
                Deliver the package to the destination
              </Text>
            </View>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>4</Text>
              </View>
              <Text style={styles.stepText}>
                Update delivery status in the tracking screen
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() =>
            router.push({
              pathname: "/(main)/DeliveryTrackingScreen",
              params: {
                userId,
                packageId: booking.packageId?._id || booking.packageId,
                bookingId: booking._id || booking.id,
              },
            })
          }
        >
          <Ionicons name="navigate" size={20} color="#fff" />
          <Text style={styles.primaryButtonText}>Track Delivery</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() =>
            router.push({
              pathname: "/(main)/MessageScreen",
              params: {
                userId,
                receiverId: booking.senderId?._id || booking.senderId,
                bookingId: booking._id || booking.id,
              },
            })
          }
        >
          <Ionicons name="chatbubble" size={20} color="#373A5A" />
          <Text style={styles.secondaryButtonText}>Message Sender</Text>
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
  successBanner: {
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#4CAF50",
    marginTop: 16,
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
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
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  detailLabel: {
    fontSize: 14,
    color: "#666",
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  statusBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4CAF50",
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
  infoTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
  },
  photosContainer: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  photoThumbnail: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  paymentCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  paymentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  paymentLabel: {
    fontSize: 14,
    color: "#666",
  },
  paymentAmount: {
    fontSize: 20,
    fontWeight: "700",
    color: "#4CAF50",
  },
  paymentStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paymentStatusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  paymentDate: {
    fontSize: 12,
    color: "#666",
  },
  messageCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  messageText: {
    fontSize: 14,
    color: "#000",
    lineHeight: 20,
  },
  stepsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
    gap: 12,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#373A5A",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: "#000",
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#373A5A",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
  },
});
