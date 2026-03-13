import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const DASHBOARD_URL = `${BASE_URL}/dashboard`;
const ROLE_URL = `${BASE_URL}/role`;

export default function CombinedDashboardScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [userRoles, setUserRoles] = useState(null);

  useEffect(() => {
    if (userId) {
      fetchDashboardData();
      fetchUserRoles();
    }
  }, [userId]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${DASHBOARD_URL}/${userId}`);
      setDashboardData(response.data.data);
    } catch (error) {
      console.error("Fetch dashboard data error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchUserRoles = async () => {
    try {
      const response = await axios.get(`${ROLE_URL}/${userId}`);
      setUserRoles(response.data.data);
    } catch (error) {
      console.error("Fetch user roles error:", error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
    fetchUserRoles();
  };

  const handleSwitchRole = async (newRole) => {
    try {
      await axios.patch(`${ROLE_URL}/${userId}/switch`, { role: newRole });
      // Refresh data
      fetchDashboardData();
      fetchUserRoles();
      
      // Navigate to appropriate dashboard
      if (newRole === "sender") {
        router.replace({
          pathname: "/(main)/SenderDashboardScreen",
          params: { userId },
        });
      } else if (newRole === "traveler") {
        router.replace({
          pathname: "/(main)/TravelerDashboardScreen",
          params: { userId },
        });
      }
    } catch (error) {
      console.error("Switch role error:", error);
      Alert.alert("Error", "Failed to switch role");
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

  if (loading && !dashboardData) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
        </View>
      </SafeAreaView>
    );
  }

  if (!dashboardData || !dashboardData.isDualRole) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            This dashboard is for users with multiple roles
          </Text>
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
        <Text style={styles.headerTitle}>Combined Dashboard</Text>
        <TouchableOpacity onPress={() => router.push("/(main)/NotificationsScreen")}>
          <Ionicons name="notifications-outline" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Role Toggle */}
      <View style={styles.roleToggleContainer}>
        <Text style={styles.roleToggleLabel}>Active Role:</Text>
        <View style={styles.roleToggleButtons}>
          <TouchableOpacity
            style={[
              styles.roleToggleButton,
              dashboardData.activeRole === "sender" && styles.roleToggleButtonActive,
            ]}
            onPress={() => handleSwitchRole("sender")}
          >
            <Ionicons
              name="cube"
              size={20}
              color={dashboardData.activeRole === "sender" ? "#fff" : "#666"}
            />
            <Text
              style={[
                styles.roleToggleButtonText,
                dashboardData.activeRole === "sender" &&
                  styles.roleToggleButtonTextActive,
              ]}
            >
              Sender
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.roleToggleButton,
              dashboardData.activeRole === "traveler" && styles.roleToggleButtonActive,
            ]}
            onPress={() => handleSwitchRole("traveler")}
          >
            <Ionicons
              name="airplane"
              size={20}
              color={dashboardData.activeRole === "traveler" ? "#fff" : "#666"}
            />
            <Text
              style={[
                styles.roleToggleButtonText,
                dashboardData.activeRole === "traveler" &&
                  styles.roleToggleButtonTextActive,
              ]}
            >
              Traveler
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() =>
                router.push({
                  pathname: "/(main)/PostPackageRequestScreen",
                  params: { userId },
                })
              }
            >
              <Ionicons name="cube" size={24} color="#fff" />
              <Text style={styles.quickActionText}>Post Package</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() =>
                router.push({
                  pathname: "/(main)/PostTripScreen",
                  params: { userId },
                })
              }
            >
              <Ionicons name="airplane" size={24} color="#fff" />
              <Text style={styles.quickActionText}>Post Trip</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sender Stats */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>As Sender</Text>
            <TouchableOpacity
              onPress={() => {
                handleSwitchRole("sender");
                router.push({
                  pathname: "/(main)/SenderDashboardScreen",
                  params: { userId },
                });
              }}
            >
              <Text style={styles.viewAllText}>View Full Dashboard</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {dashboardData.sender.stats.totalPackages}
              </Text>
              <Text style={styles.statLabel}>Packages</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {dashboardData.sender.stats.activeBookings}
              </Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: "#FFA500" }]}>
                {dashboardData.sender.stats.pendingBookings}
              </Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
          </View>
        </View>

        {/* Traveler Stats */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>As Traveler</Text>
            <TouchableOpacity
              onPress={() => {
                handleSwitchRole("traveler");
                router.push({
                  pathname: "/(main)/TravelerDashboardScreen",
                  params: { userId },
                });
              }}
            >
              <Text style={styles.viewAllText}>View Full Dashboard</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {dashboardData.traveler.stats.totalTrips}
              </Text>
              <Text style={styles.statLabel}>Trips</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {dashboardData.traveler.stats.activeBookings}
              </Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: "#4CAF50" }]}>
                ${dashboardData.traveler.stats.totalEarnings.toFixed(2)}
              </Text>
              <Text style={styles.statLabel}>Earnings</Text>
            </View>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {dashboardData.recentActivity.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="time-outline" size={64} color="#ccc" />
              <Text style={styles.emptyStateText}>No recent activity</Text>
            </View>
          ) : (
            dashboardData.recentActivity.map((activity, index) => {
              const isSender = activity.senderId?.toString() === userId;
              return (
                <View key={activity._id || index} style={styles.activityCard}>
                  <View style={styles.activityIcon}>
                    <Ionicons
                      name={
                        activity.status === "accepted"
                          ? "checkmark-circle"
                          : activity.status === "pending"
                          ? "time-outline"
                          : "close-circle"
                      }
                      size={20}
                      color={
                        activity.status === "accepted"
                          ? "#4CAF50"
                          : activity.status === "pending"
                          ? "#FFA500"
                          : "#F44336"
                      }
                    />
                  </View>
                  <View style={styles.activityContent}>
                    <Text style={styles.activityText}>
                      {isSender
                        ? `Booking ${activity.status} for ${activity.packageId?.packageName || "package"}`
                        : `Booking ${activity.status} for trip ${activity.tripId?.tripName || "trip"}`}
                    </Text>
                    <Text style={styles.activityTime}>
                      {formatDate(activity.createdAt)}
                    </Text>
                  </View>
                  <View style={styles.activityRoleBadge}>
                    <Text style={styles.activityRoleText}>
                      {isSender ? "Sender" : "Traveler"}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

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
  roleToggleContainer: {
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  roleToggleLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  roleToggleButtons: {
    flexDirection: "row",
    gap: 12,
  },
  roleToggleButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: "transparent",
  },
  roleToggleButtonActive: {
    backgroundColor: "#373A5A",
    borderColor: "#373A5A",
  },
  roleToggleButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  roleToggleButtonTextActive: {
    color: "#fff",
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
    marginBottom: 12,
  },
  viewAllText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
  },
  quickActionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  quickActionButton: {
    flex: 1,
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
  quickActionText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  statsContainer: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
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
  activityRoleBadge: {
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  activityRoleText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#2196F3",
    textTransform: "capitalize",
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
});
