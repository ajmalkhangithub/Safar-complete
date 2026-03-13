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
const TRAVELER_URL = `${BASE_URL}/traveler`;
const ROLE_URL = `${BASE_URL}/role`;
const PACKAGES_URL = `${BASE_URL}/packages`;
const BOOKINGS_URL = `${BASE_URL}/bookings`;

export default function TravelerDashboardScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
  const [userRoles, setUserRoles] = useState(null);
  const [availablePackages, setAvailablePackages] = useState([]);
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [processingPackage, setProcessingPackage] = useState(null);

  useEffect(() => {
    if (userId) {
      fetchDashboardStats();
      fetchUserRoles();
      fetchAvailablePackages();
    }
  }, [userId]);

  // Refresh data when screen comes into focus (e.g., after posting a trip)
  useFocusEffect(
    useCallback(() => {
      if (userId) {
        fetchDashboardStats();
        fetchAvailablePackages();
      }
    }, [userId])
  );

  const fetchAvailablePackages = async () => {
    try {
      setLoadingPackages(true);
      const response = await axios.get(`${PACKAGES_URL}/traveler/${userId}/available?limit=10`);
      setAvailablePackages(response.data.data || []);
    } catch (error) {
      console.error("Fetch available packages error:", error);
    } finally {
      setLoadingPackages(false);
    }
  };

  const handleAcceptPackage = async (packageId) => {
    if (!packageId) {
      Alert.alert("Error", "Package ID is missing");
      return;
    }

    if (!userId) {
      Alert.alert("Error", "User ID is missing");
      return;
    }

    if (processingPackage === packageId) {
      return; // Prevent double-clicks
    }

    try {
      Alert.alert(
        "Accept Package",
        "Are you sure you want to accept this package for delivery?",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Accept",
            onPress: async () => {
              try {
                setProcessingPackage(packageId);
                console.log("Accepting package:", packageId, "for user:", userId);
                const url = `${BOOKINGS_URL}/packages/${packageId}/accept`;
                console.log("API URL:", url);
                
                const response = await axios.post(url, {
                  userId,
                });
                
                console.log("Accept response:", response.data);
                Alert.alert(t("success"), t("packageAccepted"), [
                  {
                    text: "OK",
                    onPress: () => {
                      fetchAvailablePackages();
                      fetchDashboardStats(); // Refresh stats
                    },
                  },
                ]);
              } catch (error) {
                console.error("Accept package error:", error);
                console.error("Error response:", error.response?.data);
                const errorMessage =
                  error.response?.data?.message ||
                  error.message ||
                  "Failed to accept package";
                Alert.alert("Error", errorMessage);
              } finally {
                setProcessingPackage(null);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error("Error showing alert:", error);
      setProcessingPackage(null);
    }
  };

  const handleRejectPackage = async (packageId) => {
    if (!packageId) {
      Alert.alert("Error", "Package ID is missing");
      return;
    }

    if (!userId) {
      Alert.alert("Error", "User ID is missing");
      return;
    }

    if (processingPackage === packageId) {
      return; // Prevent double-clicks
    }

    try {
      Alert.alert(
        t("rejectPackage"),
        t("rejectPackageConfirm"),
        [
          {
            text: t("cancel"),
            style: "cancel",
          },
          {
            text: t("reject"),
            style: "destructive",
            onPress: async () => {
              try {
                setProcessingPackage(packageId);
                console.log("Rejecting package:", packageId, "for user:", userId);
                const url = `${BOOKINGS_URL}/packages/${packageId}/reject`;
                console.log("API URL:", url);
                
                const response = await axios.post(url, {
                  userId,
                  reason: "Package rejected by traveler",
                });
                
                console.log("Reject response:", response.data);
                Alert.alert("Success", "Package rejected", [
                  {
                    text: "OK",
                    onPress: () => {
                      fetchAvailablePackages();
                    },
                  },
                ]);
              } catch (error) {
                console.error("Reject package error:", error);
                console.error("Error response:", error.response?.data);
                const errorMessage =
                  error.response?.data?.message ||
                  error.message ||
                  t("rejectError");
                Alert.alert(t("error"), errorMessage);
              } finally {
                setProcessingPackage(null);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error("Error showing alert:", error);
      setProcessingPackage(null);
    }
  };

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
          text: "OK",
          onPress: () => {
            // Navigate to appropriate dashboard
            if (newRole === "sender") {
              router.replace({
                pathname: "/(main)/SenderDashboardScreen",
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

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${TRAVELER_URL}/${userId}/stats`);
      setStats(response.data.data);
    } catch (error) {
      console.error("Fetch dashboard stats error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardStats();
    fetchAvailablePackages();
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
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t("travelerDashboard")}</Text>
          <TouchableOpacity onPress={() => router.push("/(main)/NotificationsScreen")}>
            <Ionicons name="notifications-outline" size={24} color="#000" />
          </TouchableOpacity>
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
        <Text style={styles.headerTitle}>{t("travelerDashboard")}</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/(main)/BookingManagementScreen",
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
          <Text style={styles.roleSwitchLabel}>Switch to:</Text>
          <TouchableOpacity
            style={styles.roleSwitchButton}
            onPress={() => handleSwitchRole("sender")}
          >
            <Ionicons name="cube" size={18} color="#373A5A" />
            <Text style={styles.roleSwitchButtonText}>{t("senderMode")}</Text>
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
            style={styles.postTripButton}
            onPress={() =>
              router.push({
                pathname: "/(main)/PostTripScreen",
                params: { userId },
              })
            }
          >
            <Ionicons name="add-circle" size={24} color="#fff" />
            <Text style={styles.postTripButtonText}>{t("postTrip")}</Text>
          </TouchableOpacity>
        </View>

        {/* Summary Cards */}
        {stats && (
          <View style={styles.summaryContainer}>
            {/* Active Bookings Card */}
            <TouchableOpacity
              style={styles.summaryCard}
              onPress={() =>
                router.push({
                  pathname: "/(main)/BookingManagementScreen",
                  params: { userId },
                })
              }
            >
              <View style={styles.summaryCardIcon}>
                <Ionicons name="briefcase" size={32} color="#2196F3" />
              </View>
              <Text style={styles.summaryCardValue}>{stats.activeBookings}</Text>
              <Text style={styles.summaryCardLabel}>{t("activeBookings")}</Text>
            </TouchableOpacity>

            {/* Balance Card */}
            <TouchableOpacity
              style={styles.summaryCard}
              onPress={() =>
                router.push({
                  pathname: "/(main)/WalletScreen",
                  params: { userId },
                })
              }
            >
              <View style={[styles.summaryCardIcon, { backgroundColor: "#E8F5E9" }]}>
                <Ionicons name="cash" size={32} color="#4CAF50" />
              </View>
              <Text style={styles.summaryCardValue}>${stats.totalEarnings}</Text>
              <Text style={styles.summaryCardLabel}>{t("totalEarnings")}</Text>
              {parseFloat(stats.pendingEarnings) > 0 && (
                <Text style={styles.pendingText}>
                  ${stats.pendingEarnings} pending
                </Text>
              )}
            </TouchableOpacity>

            {/* Disputes Card */}
            <TouchableOpacity
              style={styles.summaryCard}
              onPress={() =>
                router.push({
                  pathname: "/(main)/DisputesScreen",
                  params: { userId },
                })
              }
            >
              <View style={[styles.summaryCardIcon, { backgroundColor: "#FFEBEE" }]}>
                <Ionicons name="flag" size={32} color="#F44336" />
              </View>
              <Text style={styles.summaryCardValue}>{stats.disputesCount}</Text>
              <Text style={styles.summaryCardLabel}>{t("disputes")}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Upcoming Trips Section */}
        {stats && stats.upcomingTrips && stats.upcomingTrips.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t("upcomingTrips")}</Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/(main)/TripListScreen",
                    params: { userId },
                  })
                }
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {stats.upcomingTrips.map((trip, index) => (
                <TouchableOpacity
                  key={trip._id || index}
                  style={styles.tripCard}
                  onPress={() =>
                    router.push({
                      pathname: "/(main)/TripDetailsScreen",
                      params: { tripId: trip._id, userId },
                    })
                  }
                >
                  <View style={styles.tripCardHeader}>
                    <Ionicons name="airplane" size={24} color="#373A5A" />
                    <Text style={styles.tripStatus}>{trip.status}</Text>
                  </View>
                  <Text style={styles.tripName} numberOfLines={1}>
                    {trip.tripName}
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
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Available Packages Section */}
        {availablePackages && availablePackages.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t("availablePackages")}</Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/(main)/PackageRequestsListScreen",
                    params: { userId },
                  })
                }
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            {loadingPackages ? (
              <ActivityIndicator size="small" color="#373A5A" />
            ) : (
              availablePackages.slice(0, 5).map((pkg, index) => {
                const packageId = pkg._id || pkg.id;
                if (!packageId) {
                  console.warn("Package missing ID:", pkg);
                }
                return (
                <View key={packageId || index} style={styles.packageCard}>
                  <View style={styles.packageHeader}>
                    <View style={styles.packageInfo}>
                      <Text style={styles.packageName}>
                        {pkg.packageName || "Package"}
                      </Text>
                      <Text style={styles.packageSender}>
                        From: {pkg.userId?.name || "Sender"}
                      </Text>
                      <View style={styles.packageRoute}>
                        <Text style={styles.packageLocation} numberOfLines={1}>
                          {pkg.originAddress?.city || "Origin"}
                        </Text>
                        <Ionicons name="arrow-forward" size={14} color="#999" />
                        <Text style={styles.packageLocation} numberOfLines={1}>
                          {pkg.destinationAddress?.city || "Destination"}
                        </Text>
                      </View>
                      {pkg.compensation && (
                        <Text style={styles.packageCompensation}>
                          ${pkg.compensation.toFixed(2)}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={styles.packageActions}>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        styles.rejectButton,
                        processingPackage === packageId && styles.actionButtonDisabled,
                      ]}
                      onPress={() => handleRejectPackage(packageId)}
                      disabled={processingPackage === packageId || !packageId}
                    >
                      {processingPackage === packageId ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <>
                          <Ionicons name="close-circle" size={18} color="#fff" />
                          <Text style={styles.rejectButtonText}>Reject</Text>
                        </>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        styles.acceptButton,
                        processingPackage === packageId && styles.actionButtonDisabled,
                      ]}
                      onPress={() => handleAcceptPackage(packageId)}
                      disabled={processingPackage === packageId || !packageId}
                    >
                      {processingPackage === packageId ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <>
                          <Ionicons name="checkmark-circle" size={18} color="#fff" />
                          <Text style={styles.acceptButtonText}>{t("accept")}</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              );
              })
            )}
          </View>
        )}

        {/* Active Bookings Section */}
        {stats && stats.activeBookingsList && stats.activeBookingsList.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Bookings</Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/(main)/BookingManagementScreen",
                    params: { userId },
                  })
                }
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            {stats.activeBookingsList.slice(0, 3).map((booking, index) => (
              <TouchableOpacity
                key={booking._id || index}
                style={styles.bookingCard}
                onPress={() =>
                  router.push({
                    pathname: "/(main)/BookingManagementScreen",
                    params: { userId },
                  })
                }
              >
                <View style={styles.bookingHeader}>
                  <View style={styles.bookingInfo}>
                    <Text style={styles.bookingPackageName}>
                      {booking.packageId?.packageName || "Package"}
                    </Text>
                    <Text style={styles.bookingSender}>
                      From: {booking.senderId?.name || "Sender"}
                    </Text>
                  </View>
                  <View style={styles.bookingAmount}>
                    <Text style={styles.bookingAmountText}>
                      ${booking.packageId?.compensation?.toFixed(2) || "0.00"}
                    </Text>
                  </View>
                </View>
                <View style={styles.bookingStatus}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: "#E8F5E9" },
                    ]}
                  >
                    <Text style={[styles.statusText, { color: "#4CAF50" }]}>
                      {booking.packageId?.status || "Active"}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Activity Section */}
        {stats && stats.recentBookings && stats.recentBookings.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            {stats.recentBookings.slice(0, 5).map((booking, index) => (
              <View key={booking._id || index} style={styles.activityCard}>
                <View style={styles.activityIcon}>
                  <Ionicons
                    name={
                      booking.status === "accepted"
                        ? "checkmark-circle"
                        : booking.status === "pending"
                        ? "time-outline"
                        : "close-circle"
                    }
                    size={20}
                    color={
                      booking.status === "accepted"
                        ? "#4CAF50"
                        : booking.status === "pending"
                        ? "#FFA500"
                        : "#F44336"
                    }
                  />
                </View>
                <View style={styles.activityContent}>
                  <Text style={styles.activityText}>
                    {booking.status === "accepted"
                      ? "Booking accepted"
                      : booking.status === "pending"
                      ? "Booking request received"
                      : "Booking rejected"}{" "}
                    for {booking.packageId?.packageName || "package"}
                  </Text>
                  <Text style={styles.activityTime}>
                    {formatDate(booking.createdAt)}
                  </Text>
                </View>
                {booking.packageId?.compensation && (
                  <Text style={styles.activityAmount}>
                    ${booking.packageId.compensation.toFixed(2)}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            router.replace({
              pathname: "/(main)/TravelerDashboardScreen",
              params: { userId },
            });
          }}
        >
          <Ionicons name="home" size={24} color="#F44336" />
          <Text style={[styles.navLabel, { color: "#F44336" }]}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {
            router.push({
              pathname: "/(main)/BookingManagementScreen",
              params: { userId },
            });
          }}
        >
          <Ionicons name="cube-outline" size={24} color="#999" />
          <Text style={styles.navLabel}>My Parcel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.centralButton}
          onPress={() => {
            router.push({
              pathname: "/(main)/PostTripScreen",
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
          <Text style={styles.navLabel}>Wallet</Text>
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
  headerRight: {
    flexDirection: "row",
    gap: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  quickActionContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  postTripButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postTripButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },
  summaryContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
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
  summaryCardIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#E3F2FD",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  summaryCardValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  summaryCardLabel: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
  pendingText: {
    fontSize: 10,
    color: "#FFA500",
    marginTop: 4,
    fontWeight: "600",
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  viewAllText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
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
    marginBottom: 8,
  },
  tripStatus: {
    fontSize: 10,
    color: "#666",
    textTransform: "capitalize",
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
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
    gap: 8,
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
    alignItems: "flex-start",
    marginBottom: 12,
  },
  bookingInfo: {
    flex: 1,
  },
  bookingPackageName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  bookingSender: {
    fontSize: 12,
    color: "#666",
  },
  bookingAmount: {
    alignItems: "flex-end",
  },
  bookingAmountText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#4CAF50",
  },
  bookingStatus: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f5f5f5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityText: {
    fontSize: 14,
    color: "#000",
    marginBottom: 4,
  },
  activityTime: {
    fontSize: 12,
    color: "#999",
  },
  activityAmount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4CAF50",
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
  packageCard: {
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
  packageHeader: {
    marginBottom: 12,
  },
  packageInfo: {
    flex: 1,
  },
  packageName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  packageSender: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  packageRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  packageLocation: {
    fontSize: 12,
    color: "#666",
    flex: 1,
  },
  packageCompensation: {
    fontSize: 16,
    fontWeight: "700",
    color: "#4CAF50",
    marginTop: 4,
  },
  packageActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  acceptButton: {
    backgroundColor: "#4CAF50",
  },
  rejectButton: {
    backgroundColor: "#F44336",
  },
  acceptButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  rejectButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  actionButtonDisabled: {
    opacity: 0.6,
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
