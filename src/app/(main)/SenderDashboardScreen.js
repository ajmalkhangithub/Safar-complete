import React, { useState, useEffect, useCallback } from "react";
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
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLanguage } from "../../contexts/LanguageContext";

const BASE_URL = "http://192.168.100.8:5000/api";
const PACKAGES_URL = `${BASE_URL}/packages`;
const ROLE_URL = `${BASE_URL}/role`;
const TRIPS_URL = `${BASE_URL}/trips`;

export default function SenderDashboardScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { userId } = useLocalSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError] = useState("");
  const [userRoles, setUserRoles] = useState(null);

  useEffect(() => {
    if (userId) {
      fetchDashboardData();
      fetchUserRoles();
    } else {
      setError("User ID is required");
      setLoading(false);
    }
  }, [userId]);

  // Refresh data when screen comes into focus (e.g., after package status changes)
  useFocusEffect(
    useCallback(() => {
      if (userId) {
        fetchDashboardData();
      }
    }, [userId])
  );

  const fetchUserRoles = async () => {
    try {
      const response = await axios.get(`${ROLE_URL}/${userId}`);
      setUserRoles(response.data.data);
    } catch (error) {
      console.error("Error fetching user roles:", error);
    }
  };

  const handleSwitchRole = async (newRole) => {
    if (!userId) return;
    
    try {
      await axios.patch(`${ROLE_URL}/${userId}/switch`, { role: newRole });
      
      // Update AsyncStorage
      const userDataString = await AsyncStorage.getItem('userData');
      if (userDataString) {
        const userData = JSON.parse(userDataString);
        userData.role = newRole;
        await AsyncStorage.setItem('userData', JSON.stringify(userData));
      }
      
      // Refresh roles
      await fetchUserRoles();
      
      Alert.alert("Success", `Switched to ${newRole} role`, [
        {
          text: t("ok"),
          onPress: () => {
            // Navigate to appropriate dashboard
            if (newRole === "traveler") {
              router.replace({
                pathname: "/(main)/TravelerDashboardScreen",
                params: { userId },
              });
            }
          },
        },
      ]);
    } catch (error) {
      console.error("Switch role error:", error);
      Alert.alert(t("error"), t("failedToSwitchRole"));
    }
  };

  const fetchDashboardData = async () => {
    try {
      setError("");
      const response = await axios.get(`${PACKAGES_URL}/sender/${userId}/dashboard`);
      setDashboardData(response.data?.data);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError(err.response?.data?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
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

  const formatStatus = (status) => {
    const statusMap = {
      pending: "Pending",
      confirmed: "Confirmed",
      in_transit: "In Transit",
      out_for_delivery: "Out for Delivery",
      delivered: "Delivered",
      cancelled: "Cancelled",
    };
    return statusMap[status] || status;
  };

  const getStatusColor = (status) => {
    const colorMap = {
      pending: "#FFA500",
      confirmed: "#4CAF50",
      in_transit: "#2196F3",
      out_for_delivery: "#9C27B0",
      delivered: "#4CAF50",
      cancelled: "#F44336",
    };
    return colorMap[status] || "#666";
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
          <Text style={styles.loadingText}>{t("loadingDashboard")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && !dashboardData) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#F44336" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchDashboardData}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { summary, recentRequests, currentBookings, availableTrips } = dashboardData || {};

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("senderDashboard")}</Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/(main)/BookingStatusScreen",
                params: { userId },
              })
            }
          >
            <Ionicons name="document-text-outline" size={24} color="#000" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/(main)/NotificationsScreen")}>
            <Ionicons name="notifications-outline" size={24} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Role Switch Section - Only show if user has both roles */}
      {userRoles && userRoles.isDualRole && (
        <View style={styles.roleSwitchContainer}>
          <Text style={styles.roleSwitchLabel}>{t("switchTo")}</Text>
          <TouchableOpacity
            style={styles.roleSwitchButton}
            onPress={() => handleSwitchRole("traveler")}
          >
            <Ionicons name="airplane" size={18} color="#373A5A" />
            <Text style={styles.roleSwitchButtonText}>{t("travelerMode")}</Text>
            <Ionicons name="chevron-forward" size={18} color="#373A5A" />
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Quick Action Button */}
        <View style={styles.quickActionContainer}>
          <TouchableOpacity
            style={styles.postRequestButton}
            onPress={() => router.push({
              pathname: "/(main)/PostPackageRequestScreen",
              params: { userId },
            })}
          >
            <Ionicons name="add-circle" size={24} color="#fff" />
            <Text style={styles.postRequestButtonText}>{t("postPackageRequest")}</Text>
          </TouchableOpacity>
        </View>

        {/* Summary Cards */}
        {summary && (
          <View style={styles.summaryContainer}>
            <Text style={styles.sectionTitle}>{t("overview")}</Text>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryCard}>
                <View style={[styles.summaryIcon, { backgroundColor: "#E3F2FD" }]}>
                  <Ionicons name="airplane" size={24} color="#2196F3" />
                </View>
                <Text style={styles.summaryValue}>{summary.activeTrips || 0}</Text>
                <Text style={styles.summaryLabel}>{t("activeTrips")}</Text>
              </View>

              <View style={styles.summaryCard}>
                <View style={[styles.summaryIcon, { backgroundColor: "#E8F5E9" }]}>
                  <Ionicons name="cash" size={24} color="#4CAF50" />
                </View>
                <Text style={styles.summaryValue}>${summary.earnings || "0.00"}</Text>
                <Text style={styles.summaryLabel}>{t("earnings")}</Text>
              </View>

              <View style={styles.summaryCard}>
                <View style={[styles.summaryIcon, { backgroundColor: "#FFF3E0" }]}>
                  <Ionicons name="time" size={24} color="#FF9800" />
                </View>
                <Text style={styles.summaryValue}>{summary.pendingDeliveries || 0}</Text>
                <Text style={styles.summaryLabel}>{t("pending")}</Text>
              </View>

              <View style={styles.summaryCard}>
                <View style={[styles.summaryIcon, { backgroundColor: "#F3E5F5" }]}>
                  <Ionicons name="cube" size={24} color="#9C27B0" />
                </View>
                <Text style={styles.summaryValue}>{summary.totalPackages || 0}</Text>
                <Text style={styles.summaryLabel}>Total Packages</Text>
              </View>
            </View>
          </View>
        )}

        {/* Current Bookings */}
        {currentBookings && currentBookings.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t("currentBookings")}</Text>
              <TouchableOpacity
                onPress={() => {
                  router.push({
                    pathname: "/(main)/OrderHistoryScreen",
                    params: { userId },
                  });
                }}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            {currentBookings.map((booking, index) => (
              <TouchableOpacity
                key={index}
                style={styles.bookingCard}
                onPress={() => {
                  router.push({
                    pathname: "/(main)/ViewDetailsScreen",
                    params: { trackingNumber: booking.trackingNumber },
                  });
                }}
              >
                <View style={styles.bookingHeader}>
                  <Text style={styles.bookingName}>{booking.packageName}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(booking.status) + "20" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: getStatusColor(booking.status) },
                      ]}
                    >
                      {formatStatus(booking.status)}
                    </Text>
                  </View>
                </View>
                <View style={styles.bookingDetails}>
                  <View style={styles.bookingDetailItem}>
                    <Ionicons name="location" size={16} color="#666" />
                    <Text style={styles.bookingDetailText}>
                      {booking.destinationAddress?.city || "N/A"}
                    </Text>
                  </View>
                  {booking.estimatedDeliveryDate && (
                    <View style={styles.bookingDetailItem}>
                      <Ionicons name="calendar" size={16} color="#666" />
                      <Text style={styles.bookingDetailText}>
                        {formatDate(booking.estimatedDeliveryDate)}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.trackingNumber}>
                  Tracking: {booking.trackingNumber}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Available Trips Section - All trips from travelers */}
        {availableTrips && availableTrips.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t("availableTrips")}</Text>
              <TouchableOpacity
                onPress={() => {
                  router.push({
                    pathname: "/(main)/TripListScreen",
                    params: { userId },
                  });
                }}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {availableTrips.slice(0, 5).map((trip, index) => (
                <TouchableOpacity
                  key={trip._id || index}
                  style={styles.tripCard}
                  onPress={() => {
                    router.push({
                      pathname: "/(main)/TripDetailsScreen",
                      params: { tripId: trip._id, userId },
                    });
                  }}
                >
                  <View style={styles.tripCardHeader}>
                    <Ionicons name="airplane" size={24} color="#373A5A" />
                    <Text style={styles.tripStatus}>{trip.status}</Text>
                  </View>
                  <Text style={styles.tripName} numberOfLines={1}>
                    {trip.tripName || "Trip"}
                  </Text>
                  <View style={styles.tripRoute}>
                    <Text style={styles.tripLocation} numberOfLines={1}>
                      {trip.originAddress?.city || "Origin"}
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color="#999" />
                    <Text style={styles.tripLocation} numberOfLines={1}>
                      {trip.destinationAddress?.city || "Destination"}
                    </Text>
                  </View>
                  <Text style={styles.tripDate}>
                    {formatDate(trip.departureDate)}
                  </Text>
                  {trip.userId && (
                    <Text style={styles.tripTraveler}>
                      By: {trip.userId.name || "Traveler"}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Recent Package Requests */}
        {recentRequests && recentRequests.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Package Requests</Text>
              <TouchableOpacity
                onPress={() => {
                  router.push({
                    pathname: "/(main)/PackageRequestsListScreen",
                    params: { userId },
                  });
                }}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            {recentRequests.map((request, index) => {
              // Get booking status
              const bookingStatus = request.bookingStatus;
              const traveler = request.traveler;
              const getBookingStatusColor = (status) => {
                if (status === "accepted") return "#4CAF50";
                if (status === "rejected") return "#F44336";
                if (status === "pending") return "#FFA500";
                return "#999";
              };
              const getBookingStatusText = (status) => {
                if (status === "accepted") return "Accepted";
                if (status === "rejected") return "Rejected";
                if (status === "pending") return "Pending";
                return "Awaiting Response";
              };
              
              return (
                <TouchableOpacity
                  key={index}
                  style={styles.requestCard}
                  onPress={() => {
                    router.push({
                      pathname: "/(main)/ViewDetailsScreen",
                      params: { trackingNumber: request.trackingNumber },
                    });
                  }}
                >
                  <View style={styles.requestHeader}>
                    <View style={styles.requestInfo}>
                      <Text style={styles.requestName}>{request.packageName}</Text>
                      <Text style={styles.requestDate}>
                        {formatDate(request.createdAt)}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: getStatusColor(request.status) + "20" },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusColor(request.status) },
                        ]}
                      >
                        {formatStatus(request.status)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.requestDetails}>
                    <Ionicons name="location" size={16} color="#666" />
                    <Text style={styles.requestDetailText}>
                      To: {request.destinationAddress?.city || "N/A"}
                    </Text>
                  </View>
                  {/* Booking Status */}
                  {bookingStatus && (
                    <View style={styles.bookingStatusContainer}>
                      <View
                        style={[
                          styles.bookingStatusBadge,
                          { backgroundColor: getBookingStatusColor(bookingStatus) + "20" },
                        ]}
                      >
                        <Ionicons
                          name={
                            bookingStatus === "accepted"
                              ? "checkmark-circle"
                              : bookingStatus === "rejected"
                              ? "close-circle"
                              : "time-outline"
                          }
                          size={14}
                          color={getBookingStatusColor(bookingStatus)}
                        />
                        <Text
                          style={[
                            styles.bookingStatusText,
                            { color: getBookingStatusColor(bookingStatus) },
                          ]}
                        >
                          {getBookingStatusText(bookingStatus)}
                        </Text>
                      </View>
                      {traveler && bookingStatus === "accepted" && (
                        <Text style={styles.travelerName}>
                          Traveler: {traveler.name}
                        </Text>
                      )}
                    </View>
                  )}
                  {!bookingStatus && request.status === "pending" && (
                    <View style={styles.bookingStatusContainer}>
                      <Text style={styles.awaitingText}>
                        Awaiting traveler response...
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Empty State */}
        {(!currentBookings || currentBookings.length === 0) &&
          (!recentRequests || recentRequests.length === 0) && (
            <View style={styles.emptyState}>
              <Ionicons name="cube-outline" size={64} color="#ccc" />
              <Text style={styles.emptyStateText}>{t("noPackagesYet")}</Text>
              <Text style={styles.emptyStateSubtext}>
                Post your first package request to get started
              </Text>
              <TouchableOpacity
                style={styles.emptyStateButton}
                onPress={() => router.push("/(main)/SendPackageScreen")}
              >
                <Text style={styles.emptyStateButtonText}>{t("postPackageRequest")}</Text>
              </TouchableOpacity>
            </View>
          )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            router.replace({
              pathname: "/(main)/SenderDashboardScreen",
              params: { userId },
            });
          }}
        >
          <Ionicons name="home" size={24} color="#F44336" />
          <Text style={[styles.navLabel, { color: "#F44336" }]}>{t("home")}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            router.push({
              pathname: "/(main)/OrderHistoryScreen",
              params: { userId },
            });
          }}
        >
          <Ionicons name="cube-outline" size={24} color="#999" />
          <Text style={styles.navLabel}>{t("myOrders")}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.centralButton}
          onPress={() => {
            router.push({
              pathname: "/(main)/PostPackageRequestScreen",
              params: { userId },
            });
          }}
        >
          <Ionicons name="airplane" size={28} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            router.push({
              pathname: "/(main)/WalletScreen",
              params: { userId },
            });
          }}
        >
          <Ionicons name="wallet-outline" size={24} color="#999" />
          <Text style={styles.navLabel}>{t("wallet")}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            router.push({
              pathname: "/(main)/ProfileScreen",
              params: { userId },
            });
          }}
        >
          <Ionicons name="person-outline" size={24} color="#999" />
          <Text style={styles.navLabel}>Profile</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#666",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  retryButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "#373A5A",
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  quickActionContainer: {
    padding: 20,
  },
  postRequestButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  postRequestButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  summaryContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  section: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
  bookingCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
    marginBottom: 12,
  },
  bookingName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  bookingDetails: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 8,
  },
  bookingDetailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  bookingDetailText: {
    fontSize: 14,
    color: "#666",
  },
  trackingNumber: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  requestCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  requestInfo: {
    flex: 1,
  },
  requestName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  requestDate: {
    fontSize: 12,
    color: "#999",
  },
  requestDetails: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  requestDetailText: {
    fontSize: 14,
    color: "#666",
  },
  bookingStatusContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  bookingStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  bookingStatusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  travelerName: {
    fontSize: 12,
    color: "#666",
    marginTop: 6,
    fontStyle: "italic",
  },
  awaitingText: {
    fontSize: 12,
    color: "#999",
    fontStyle: "italic",
  },
  tripCard: {
    width: 200,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tripCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  tripName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 8,
  },
  tripRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  tripLocation: {
    fontSize: 12,
    color: "#666",
    flex: 1,
  },
  tripDate: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  tripStatus: {
    fontSize: 10,
    fontWeight: "600",
    color: "#4CAF50",
    textTransform: "uppercase",
  },
  tripTraveler: {
    fontSize: 11,
    color: "#667EEA",
    fontWeight: "500",
    marginTop: 4,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
  },
  emptyStateButton: {
    backgroundColor: "#373A5A",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  roleSwitchContainer: {
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#BBDEFB",
  },
  roleSwitchLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
    fontWeight: "600",
  },
  roleSwitchButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  roleSwitchButtonText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-start",
    backgroundColor: "#fff",
    paddingTop: 8,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    minHeight: 70,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
  navLabel: {
    fontSize: 11,
    color: "#999",
    marginTop: 4,
    fontWeight: "500",
  },
  centralButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#F44336",
    justifyContent: "center",
    alignItems: "center",
    marginTop: -32,
    shadowColor: "#F44336",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 5,
    borderColor: "#fff",
  },
});
