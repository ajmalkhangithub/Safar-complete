import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
  FlatList,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { LineChart, PieChart } from "react-native-chart-kit";

const BASE_URL = "http://192.168.100.8:5000/api/admin";
const screenWidth = Dimensions.get("window").width;

export default function AdminDashboardScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
  const [adminUser, setAdminUser] = useState(null);

  useEffect(() => {
    loadAdminData();
    fetchDashboardStats();
  }, []);

  const loadAdminData = async () => {
    try {
      const adminData = await AsyncStorage.getItem("adminUser");
      if (adminData) {
        setAdminUser(JSON.parse(adminData));
      }
    } catch (error) {
      console.error("Load admin data error:", error);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const userId = await AsyncStorage.getItem("userId");
      
      if (!userId) {
        Alert.alert("Error", "Session expired. Please login again.");
        router.replace("/(admin)/AdminLoginScreen");
        return;
      }

      console.log("Fetching dashboard stats for userId:", userId);
      
      const response = await axios.get(`${BASE_URL}/dashboard/stats`, {
        params: { userId },
      });
      
      console.log("Dashboard stats response:", response.data);
      setStats(response.data.data);
    } catch (error) {
      console.error("Fetch dashboard stats error:", error.response?.data || error.message);
      
      if (error.response?.status === 401 || error.response?.status === 403) {
        Alert.alert("Authentication Error", "Session expired or unauthorized. Please login again.", [
          {
            text: "OK",
            onPress: () => router.replace("/(admin)/AdminLoginScreen"),
          },
        ]);
      } else {
        Alert.alert("Error", error.response?.data?.message || "Failed to load dashboard statistics");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardStats();
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem("adminUser");
          await AsyncStorage.removeItem("isAdmin");
          router.replace("/(auth)/LoginScreen");
        },
      },
    ]);
  };

  if (loading && !stats) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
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
        <View>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <Text style={styles.headerSubtitle}>
            Welcome back, {adminUser?.name || "Admin"}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color="#F44336" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Overview Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: "#E3F2FD" }]}>
              <Ionicons name="people" size={32} color="#2196F3" />
              <Text style={styles.statValue}>{stats?.overview.totalUsers || 0}</Text>
              <Text style={styles.statLabel}>Total Users</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: "#F3E5F5" }]}>
              <Ionicons name="cube" size={32} color="#9C27B0" />
              <Text style={styles.statValue}>{stats?.overview.totalPackages || 0}</Text>
              <Text style={styles.statLabel}>Total Packages</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: "#E8F5E9" }]}>
              <Ionicons name="car" size={32} color="#4CAF50" />
              <Text style={styles.statValue}>{stats?.overview.totalTrips || 0}</Text>
              <Text style={styles.statLabel}>Total Trips</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: "#FFF3E0" }]}>
              <Ionicons name="calendar" size={32} color="#FF9800" />
              <Text style={styles.statValue}>{stats?.overview.totalBookings || 0}</Text>
              <Text style={styles.statLabel}>Total Bookings</Text>
            </View>
          </View>
        </View>

        {/* Active Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Active Now</Text>
          <View style={styles.activeStatsContainer}>
            <View style={styles.activeStatItem}>
              <View style={styles.activeStatIcon}>
                <Ionicons name="person-add" size={20} color="#2196F3" />
              </View>
              <View style={styles.activeStatInfo}>
                <Text style={styles.activeStatValue}>{stats?.active.activeUsers || 0}</Text>
                <Text style={styles.activeStatLabel}>New Users (30d)</Text>
              </View>
            </View>
            <View style={styles.activeStatItem}>
              <View style={styles.activeStatIcon}>
                <Ionicons name="cube-outline" size={20} color="#9C27B0" />
              </View>
              <View style={styles.activeStatInfo}>
                <Text style={styles.activeStatValue}>{stats?.active.activePackages || 0}</Text>
                <Text style={styles.activeStatLabel}>Active Packages</Text>
              </View>
            </View>
            <View style={styles.activeStatItem}>
              <View style={styles.activeStatIcon}>
                <Ionicons name="car-outline" size={20} color="#4CAF50" />
              </View>
              <View style={styles.activeStatInfo}>
                <Text style={styles.activeStatValue}>{stats?.active.activeTrips || 0}</Text>
                <Text style={styles.activeStatLabel}>Active Trips</Text>
              </View>
            </View>
            <View style={styles.activeStatItem}>
              <View style={styles.activeStatIcon}>
                <Ionicons name="time-outline" size={20} color="#FF9800" />
              </View>
              <View style={styles.activeStatInfo}>
                <Text style={styles.activeStatValue}>{stats?.active.pendingBookings || 0}</Text>
                <Text style={styles.activeStatLabel}>Pending Bookings</Text>
              </View>
            </View>
          </View>
        </View>

        {/* User Distribution */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>User Distribution</Text>
          <View style={styles.distributionContainer}>
            <View style={styles.distributionItem}>
              <View style={[styles.distributionBar, { backgroundColor: "#2196F3" }]}>
                <Text style={styles.distributionValue}>{stats?.userDistribution.travelers || 0}</Text>
              </View>
              <Text style={styles.distributionLabel}>Travelers</Text>
            </View>
            <View style={styles.distributionItem}>
              <View style={[styles.distributionBar, { backgroundColor: "#4CAF50" }]}>
                <Text style={styles.distributionValue}>{stats?.userDistribution.senders || 0}</Text>
              </View>
              <Text style={styles.distributionLabel}>Senders</Text>
            </View>
            <View style={styles.distributionItem}>
              <View style={[styles.distributionBar, { backgroundColor: "#FF9800" }]}>
                <Text style={styles.distributionValue}>{stats?.userDistribution.admins || 0}</Text>
              </View>
              <Text style={styles.distributionLabel}>Admins</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push("/(admin)/UsersManagementScreen")}
            >
              <View style={[styles.actionIcon, { backgroundColor: "#E3F2FD" }]}>
                <Ionicons name="people" size={24} color="#2196F3" />
              </View>
              <Text style={styles.actionTitle}>Manage Users</Text>
              <Text style={styles.actionSubtitle}>View & edit users</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push("/(admin)/KYCManagementScreen")}
            >
              <View style={[styles.actionIcon, { backgroundColor: "#E8F5E9" }]}>
                <Ionicons name="document-text" size={24} color="#4CAF50" />
              </View>
              <Text style={styles.actionTitle}>KYC Requests</Text>
              <Text style={styles.actionSubtitle}>Verify identities</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push("/(admin)/PackagesManagementScreen")}
            >
              <View style={[styles.actionIcon, { backgroundColor: "#F3E5F5" }]}>
                <Ionicons name="cube" size={24} color="#9C27B0" />
              </View>
              <Text style={styles.actionTitle}>Packages</Text>
              <Text style={styles.actionSubtitle}>Monitor packages</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push("/(admin)/TripsManagementScreen")}
            >
              <View style={[styles.actionIcon, { backgroundColor: "#FFF3E0" }]}>
                <Ionicons name="car" size={24} color="#FF9800" />
              </View>
              <Text style={styles.actionTitle}>Trips</Text>
              <Text style={styles.actionSubtitle}>View all trips</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push("/(admin)/EscrowManagementScreen")}
            >
              <View style={[styles.actionIcon, { backgroundColor: "#E1F5FE" }]}>
                <Ionicons name="wallet" size={24} color="#03A9F4" />
              </View>
              <Text style={styles.actionTitle}>Escrow</Text>
              <Text style={styles.actionSubtitle}>Manage payments</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push("/(admin)/ReportsManagementScreen")}
            >
              <View style={[styles.actionIcon, { backgroundColor: "#FFEBEE" }]}>
                <Ionicons name="alert-circle" size={24} color="#F44336" />
              </View>
              <Text style={styles.actionTitle}>Reports</Text>
              <Text style={styles.actionSubtitle}>View disputes</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Alerts Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alerts</Text>
          <View style={styles.alertsContainer}>
            <TouchableOpacity
              style={styles.alertCard}
              onPress={() => router.push("/(admin)/KYCManagementScreen")}
            >
              <View style={styles.alertIconContainer}>
                <Ionicons name="document-text" size={24} color="#F44336" />
                {(stats?.alerts?.pendingKYC || 0) > 0 && (
                  <View style={styles.alertBadge}>
                    <Text style={styles.alertBadgeText}>{stats?.alerts?.pendingKYC}</Text>
                  </View>
                )}
              </View>
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>Pending KYC</Text>
                <Text style={styles.alertDescription}>
                  {stats?.alerts?.pendingKYC || 0} verification request{(stats?.alerts?.pendingKYC || 0) !== 1 ? 's' : ''} waiting
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.alertCard}
              onPress={() => router.push("/(admin)/ReportsManagementScreen")}
            >
              <View style={styles.alertIconContainer}>
                <Ionicons name="alert-circle" size={24} color="#F44336" />
                {(stats?.alerts?.disputedParcels || 0) > 0 && (
                  <View style={styles.alertBadge}>
                    <Text style={styles.alertBadgeText}>{stats?.alerts?.disputedParcels}</Text>
                  </View>
                )}
              </View>
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>Disputed Parcels</Text>
                <Text style={styles.alertDescription}>
                  {stats?.alerts?.disputedParcels || 0} dispute{(stats?.alerts?.disputedParcels || 0) !== 1 ? 's' : ''} need resolution
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.alertCard}
              onPress={() => router.push("/(admin)/EscrowManagementScreen")}
            >
              <View style={styles.alertIconContainer}>
                <Ionicons name="warning" size={24} color="#F44336" />
                {(stats?.alerts?.failedPayments || 0) > 0 && (
                  <View style={styles.alertBadge}>
                    <Text style={styles.alertBadgeText}>{stats?.alerts?.failedPayments}</Text>
                  </View>
                )}
              </View>
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>Failed Payments</Text>
                <Text style={styles.alertDescription}>
                  {stats?.alerts?.failedPayments || 0} payment issue{(stats?.alerts?.failedPayments || 0) !== 1 ? 's' : ''} detected
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.activityContainer}>
            {stats?.recentActivities && stats.recentActivities.length > 0 ? (
              <FlatList
                data={stats.recentActivities}
                keyExtractor={(item, index) => `activity-${index}`}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <View style={styles.activityItem}>
                    <View style={styles.activityIcon}>
                      <Ionicons name={item.icon} size={20} color="#2196F3" />
                    </View>
                    <View style={styles.activityContent}>
                      <Text style={styles.activityTitle}>{item.title}</Text>
                      <Text style={styles.activityDescription}>{item.description}</Text>
                      <Text style={styles.activityTime}>
                        {new Date(item.timestamp).toLocaleDateString()} at{' '}
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                  </View>
                )}
              />
            ) : (
              <View style={styles.emptyActivity}>
                <Ionicons name="time-outline" size={48} color="#CCC" />
                <Text style={styles.emptyActivityText}>No recent activity</Text>
              </View>
            )}
          </View>
        </View>

        {/* Charts Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Analytics</Text>
          
          {/* Monthly Users Growth Chart */}
          {stats?.monthlyUsersGrowth && stats.monthlyUsersGrowth.length > 0 && (
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>Monthly User Growth</Text>
              <LineChart
                data={{
                  labels: stats.monthlyUsersGrowth.map(item => item.month),
                  datasets: [{
                    data: stats.monthlyUsersGrowth.map(item => item.count),
                  }]
                }}
                width={screenWidth - 60}
                height={220}
                yAxisLabel=""
                yAxisSuffix=""
                chartConfig={{
                  backgroundColor: "#fff",
                  backgroundGradientFrom: "#fff",
                  backgroundGradientTo: "#fff",
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                  style: {
                    borderRadius: 16
                  },
                  propsForDots: {
                    r: "6",
                    strokeWidth: "2",
                    stroke: "#2196F3"
                  }
                }}
                bezier
                style={styles.chart}
              />
            </View>
          )}

          {/* Package Status Distribution Chart */}
          {stats?.packagesByStatus && Object.keys(stats.packagesByStatus).length > 0 && (
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>Package Status Distribution</Text>
              <PieChart
                data={Object.entries(stats.packagesByStatus)
                  .filter(([_, value]) => value > 0)
                  .map(([key, value], index) => ({
                    name: key.charAt(0).toUpperCase() + key.slice(1),
                    population: value,
                    color: ['#2196F3', '#4CAF50', '#FF9800', '#F44336', '#9C27B0'][index % 5],
                    legendFontColor: "#000",
                    legendFontSize: 12
                  }))}
                width={screenWidth - 60}
                height={220}
                chartConfig={{
                  color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                }}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="15"
                absolute
                style={styles.chart}
              />
            </View>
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
    backgroundColor: "#F5F5F5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  logoutButton: {
    padding: 8,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    width: "48%",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: "center",
  },
  statValue: {
    fontSize: 28,
    fontWeight: "700",
    color: "#000",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
    textAlign: "center",
  },
  activeStatsContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
  },
  activeStatItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  activeStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5F5F5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  activeStatInfo: {
    flex: 1,
  },
  activeStatValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  activeStatLabel: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  distributionContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
  },
  distributionItem: {
    marginBottom: 16,
  },
  distributionBar: {
    height: 50,
    borderRadius: 8,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  distributionValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
  },
  distributionLabel: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  actionCard: {
    width: "48%",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  actionSubtitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  // Alert styles
  alertsContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  alertIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFEBEE",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    position: "relative",
  },
  alertBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#F44336",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  alertBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  alertDescription: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  // Activity styles
  activityContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
  },
  activityItem: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E3F2FD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#000",
  },
  activityDescription: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  activityTime: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  emptyActivity: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyActivityText: {
    fontSize: 14,
    color: "#999",
    marginTop: 8,
  },
  // Chart styles
  chartCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  chart: {
    borderRadius: 8,
    marginVertical: 8,
  },
});
