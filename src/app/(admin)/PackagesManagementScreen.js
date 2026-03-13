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
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/admin";

export default function PackagesManagementScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [packages, setPackages] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    fetchPackages();
  }, [page, statusFilter]);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const userId = await AsyncStorage.getItem("userId");

      if (!userId) {
        Alert.alert("Error", "Session expired. Please login again.");
        router.replace("/(admin)/AdminLoginScreen");
        return;
      }

      const response = await axios.get(`${BASE_URL}/packages`, {
        params: {
          userId,
          page,
          limit: 20,
          search: searchQuery,
          status: statusFilter,
        },
      });

      setPackages(response.data.data.packages);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error("Fetch packages error:", error.response?.data || error.message);

      if (error.response?.status === 401 || error.response?.status === 403) {
        Alert.alert("Authentication Error", "Session expired. Please login again.", [
          { text: "OK", onPress: () => router.replace("/(admin)/AdminLoginScreen") },
        ]);
      } else {
        Alert.alert("Error", error.response?.data?.message || "Failed to load packages");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchPackages();
  };

  const handleCancelPackage = async (packageId) => {
    try {
      const userId = await AsyncStorage.getItem("userId");

      Alert.alert(
        "Cancel Package",
        "Are you sure you want to cancel this package? This action cannot be undone.",
        [
          { text: "No", style: "cancel" },
          {
            text: "Yes, Cancel",
            style: "destructive",
            onPress: async () => {
              try {
                await axios.patch(
                  `${BASE_URL}/packages/${packageId}/cancel`,
                  { userId, reason: "Admin cancelled" }
                );
                Alert.alert("Success", "Package cancelled successfully");
                fetchPackages();
              } catch (error) {
                Alert.alert("Error", error.response?.data?.message || "Failed to cancel package");
              }
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert("Error", "Session error");
    }
  };

  const handleMarkDispute = async (packageId) => {
    try {
      const userId = await AsyncStorage.getItem("userId");

      Alert.prompt(
        "Mark as Disputed",
        "Please provide a reason for this dispute:",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Create Dispute",
            onPress: async (description) => {
              if (!description) {
                Alert.alert("Error", "Please provide a reason");
                return;
              }

              try {
                await axios.post(
                  `${BASE_URL}/packages/${packageId}/dispute`,
                  { userId, reason: "admin_review", description }
                );
                Alert.alert("Success", "Dispute report created successfully");
              } catch (error) {
                Alert.alert("Error", error.response?.data?.message || "Failed to create dispute");
              }
            },
          },
        ],
        "plain-text"
      );
    } catch (error) {
      Alert.alert("Error", "Session error");
    }
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case "paid":
        return "#4CAF50";
      case "pending":
        return "#FF9800";
      case "refunded":
        return "#F44336";
      case "released":
        return "#2196F3";
      default:
        return "#757575";
    }
  };

  const getPaymentStatusLabel = (status) => {
    return status?.toUpperCase() || "PENDING";
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "#FF9800";
      case "confirmed":
        return "#2196F3";
      case "in_transit":
        return "#9C27B0";
      case "delivered":
        return "#4CAF50";
      case "cancelled":
        return "#F44336";
      default:
        return "#757575";
    }
  };

  const getStatusLabel = (status) => {
    return status?.replace("_", " ").toUpperCase() || "UNKNOWN";
  };

  if (loading && packages.length === 0) {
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Package Management</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search and Filter */}
      <View style={styles.filterContainer}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#999" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by tracking number or name..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={fetchPackages}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterButtons}
        >
          <TouchableOpacity
            style={[styles.filterButton, statusFilter === "" && styles.filterButtonActive]}
            onPress={() => {
              setStatusFilter("");
              setPage(1);
            }}
          >
            <Text style={[styles.filterButtonText, statusFilter === "" && styles.filterButtonTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {["pending", "confirmed", "in_transit", "delivered", "cancelled"].map((status) => (
            <TouchableOpacity
              key={status}
              style={[styles.filterButton, statusFilter === status && styles.filterButtonActive]}
              onPress={() => {
                setStatusFilter(status);
                setPage(1);
              }}
            >
              <Text style={[styles.filterButtonText, statusFilter === status && styles.filterButtonTextActive]}>
                {getStatusLabel(status)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats Summary */}
        {pagination && (
          <View style={styles.statsBar}>
            <Text style={styles.statsText}>
              Showing {packages.length} of {pagination.total} packages
            </Text>
          </View>
        )}

        {/* Packages List */}
        <View style={styles.listContainer}>
          {packages.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cube-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No packages found</Text>
            </View>
          ) : (
            packages.map((pkg) => (
              <View key={pkg._id} style={styles.packageCard}>
                <View style={styles.packageHeader}>
                  <View style={styles.packageTitleContainer}>
                    <Text style={styles.packageName}>{pkg.packageName}</Text>
                    <Text style={styles.trackingNumber}>#{pkg.trackingNumber}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(pkg.status) }]}>
                    <Text style={styles.statusText}>{getStatusLabel(pkg.status)}</Text>
                  </View>
                </View>

                <View style={styles.packageInfo}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionLabel}>Sender:</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>
                      {pkg.userId?.name || "Unknown User"}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="mail-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>
                      {pkg.userId?.email || "N/A"}
                    </Text>
                  </View>

                  {pkg.booking?.travelerId && (
                    <>
                      <View style={styles.sectionHeader}>
                        <Text style={styles.sectionLabel}>Traveler:</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Ionicons name="person" size={16} color="#666" />
                        <Text style={styles.infoText}>
                          {pkg.booking.travelerId.name}
                        </Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Ionicons name="mail" size={16} color="#666" />
                        <Text style={styles.infoText}>
                          {pkg.booking.travelerId.email}
                        </Text>
                      </View>
                    </>
                  )}

                  <View style={styles.separator} />
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={16} color="#666" />
                    <Text style={styles.infoText} numberOfLines={1}>
                      {pkg.originAddress?.city || "N/A"} → {pkg.destinationAddress?.city || "N/A"}
                    </Text>
                  </View>
                  {pkg.weight && (
                    <View style={styles.infoRow}>
                      <Ionicons name="scale-outline" size={16} color="#666" />
                      <Text style={styles.infoText}>{pkg.weight} kg</Text>
                    </View>
                  )}
                  {pkg.compensation && (
                    <View style={styles.infoRow}>
                      <Ionicons name="cash-outline" size={16} color="#666" />
                      <Text style={styles.infoText}>${pkg.compensation}</Text>
                    </View>
                  )}

                  {/* Payment Status */}
                  {pkg.booking?.paymentStatus && (
                    <View style={styles.infoRow}>
                      <Ionicons name="wallet-outline" size={16} color="#666" />
                      <Text style={styles.infoText}>Payment: </Text>
                      <View style={[styles.paymentBadge, { backgroundColor: getPaymentStatusColor(pkg.booking.paymentStatus) }]}>
                        <Text style={styles.paymentText}>{getPaymentStatusLabel(pkg.booking.paymentStatus)}</Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Actions */}
                <View style={styles.actionsContainer}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.viewButton]}
                    onPress={() => {
                      Alert.alert("Package Details", `Package ID: ${pkg._id}\nTracking: ${pkg.trackingNumber}\nStatus: ${pkg.status}`);
                    }}
                  >
                    <Ionicons name="eye-outline" size={18} color="#2196F3" />
                    <Text style={[styles.actionButtonText, { color: "#2196F3" }]}>View</Text>
                  </TouchableOpacity>

                  {pkg.status !== "cancelled" && pkg.status !== "delivered" && (
                    <TouchableOpacity
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={() => handleCancelPackage(pkg._id)}
                    >
                      <Ionicons name="close-circle-outline" size={18} color="#F44336" />
                      <Text style={[styles.actionButtonText, { color: "#F44336" }]}>Cancel</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={[styles.actionButton, styles.disputeButton]}
                    onPress={() => handleMarkDispute(pkg._id)}
                  >
                    <Ionicons name="alert-circle-outline" size={18} color="#FF9800" />
                    <Text style={[styles.actionButtonText, { color: "#FF9800" }]}>Dispute</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.packageFooter}>
                  <Text style={styles.dateText}>
                    Created: {new Date(pkg.createdAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <View style={styles.pagination}>
            <TouchableOpacity
              style={[styles.paginationButton, page === 1 && styles.paginationButtonDisabled]}
              onPress={() => setPage(page - 1)}
              disabled={page === 1}
            >
              <Ionicons name="chevron-back" size={20} color={page === 1 ? "#CCC" : "#373A5A"} />
            </TouchableOpacity>
            <Text style={styles.paginationText}>
              Page {page} of {pagination.pages}
            </Text>
            <TouchableOpacity
              style={[
                styles.paginationButton,
                page === pagination.pages && styles.paginationButtonDisabled,
              ]}
              onPress={() => setPage(page + 1)}
              disabled={page === pagination.pages}
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={page === pagination.pages ? "#CCC" : "#373A5A"}
              />
            </TouchableOpacity>
          </View>
        )}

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
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  filterContainer: {
    backgroundColor: "#fff",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: "#000",
  },
  filterButtons: {
    paddingLeft: 20,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: "#F5F5F5",
  },
  filterButtonActive: {
    backgroundColor: "#373A5A",
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666",
  },
  filterButtonTextActive: {
    color: "#fff",
  },
  statsBar: {
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  statsText: {
    fontSize: 13,
    color: "#666",
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    marginTop: 16,
  },
  packageCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  packageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  packageTitleContainer: {
    flex: 1,
  },
  packageName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  trackingNumber: {
    fontSize: 13,
    color: "#666",
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
  },
  packageInfo: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
    flex: 1,
  },
  sectionHeader: {
    marginTop: 8,
    marginBottom: 4,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#373A5A",
  },
  separator: {
    height: 1,
    backgroundColor: "#F5F5F5",
    marginVertical: 8,
  },
  paymentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 4,
  },
  paymentText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#fff",
  },
  actionsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F5F5F5",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    marginHorizontal: 4,
    justifyContent: "center",
  },
  viewButton: {
    borderColor: "#2196F3",
    backgroundColor: "#E3F2FD",
  },
  cancelButton: {
    borderColor: "#F44336",
    backgroundColor: "#FFEBEE",
  },
  disputeButton: {
    borderColor: "#FF9800",
    backgroundColor: "#FFF3E0",
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 4,
  },
  packageFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F5F5F5",
    marginTop: 8,
  },
  dateText: {
    fontSize: 12,
    color: "#999",
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },
  paginationButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#fff",
    marginHorizontal: 8,
  },
  paginationButtonDisabled: {
    backgroundColor: "#F5F5F5",
  },
  paginationText: {
    fontSize: 14,
    color: "#666",
    marginHorizontal: 16,
  },
});
