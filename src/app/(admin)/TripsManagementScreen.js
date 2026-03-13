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

export default function TripsManagementScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [trips, setTrips] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    fetchTrips();
  }, [page, statusFilter]);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const userId = await AsyncStorage.getItem("userId");

      if (!userId) {
        Alert.alert("Error", "Session expired. Please login again.");
        router.replace("/(admin)/AdminLoginScreen");
        return;
      }

      const response = await axios.get(`${BASE_URL}/trips`, {
        params: {
          userId,
          page,
          limit: 20,
          search: searchQuery,
          status: statusFilter,
        },
      });

      setTrips(response.data.data.trips);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error("Fetch trips error:", error.response?.data || error.message);

      if (error.response?.status === 401 || error.response?.status === 403) {
        Alert.alert("Authentication Error", "Session expired. Please login again.", [
          { text: "OK", onPress: () => router.replace("/(admin)/AdminLoginScreen") },
        ]);
      } else {
        Alert.alert("Error", error.response?.data?.message || "Failed to load trips");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchTrips();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "planned":
        return "#2196F3";
      case "upcoming":
        return "#FF9800";
      case "in_progress":
        return "#9C27B0";
      case "completed":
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

  if (loading && trips.length === 0) {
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
        <Text style={styles.headerTitle}>Trip Management</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search and Filter */}
      <View style={styles.filterContainer}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#999" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by trip name..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={fetchTrips}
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
          {["planned", "upcoming", "in_progress", "completed", "cancelled"].map((status) => (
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
              Showing {trips.length} of {pagination.total} trips
            </Text>
          </View>
        )}

        {/* Trips List */}
        <View style={styles.listContainer}>
          {trips.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="car-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No trips found</Text>
            </View>
          ) : (
            trips.map((trip) => (
              <View key={trip._id} style={styles.tripCard}>
                <View style={styles.tripHeader}>
                  <View style={styles.tripTitleContainer}>
                    <Text style={styles.tripName}>{trip.tripName}</Text>
                    <Text style={styles.transportMode}>
                      {trip.transportMode?.toUpperCase() || "N/A"}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) }]}>
                    <Text style={styles.statusText}>{getStatusLabel(trip.status)}</Text>
                  </View>
                </View>

                <View style={styles.tripInfo}>
                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>
                      {trip.userId?.name || "Unknown User"}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="mail-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>
                      {trip.userId?.email || "N/A"}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={16} color="#666" />
                    <Text style={styles.infoText} numberOfLines={1}>
                      {trip.originAddress?.city || "N/A"} → {trip.destinationAddress?.city || "N/A"}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="calendar-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>
                      {new Date(trip.departureDate).toLocaleDateString()}
                    </Text>
                  </View>
                  {trip.maxWeight && (
                    <View style={styles.infoRow}>
                      <Ionicons name="scale-outline" size={16} color="#666" />
                      <Text style={styles.infoText}>Max: {trip.maxWeight} kg</Text>
                    </View>
                  )}
                  {trip.suggestedReward && (
                    <View style={styles.infoRow}>
                      <Ionicons name="cash-outline" size={16} color="#666" />
                      <Text style={styles.infoText}>${trip.suggestedReward}</Text>
                    </View>
                  )}
                </View>

                {trip.description && (
                  <View style={styles.descriptionContainer}>
                    <Text style={styles.descriptionText} numberOfLines={2}>
                      {trip.description}
                    </Text>
                  </View>
                )}

                <View style={styles.tripFooter}>
                  <Text style={styles.dateText}>
                    Created: {new Date(trip.createdAt).toLocaleDateString()}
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
  tripCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  tripHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  tripTitleContainer: {
    flex: 1,
  },
  tripName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  transportMode: {
    fontSize: 12,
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
  tripInfo: {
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
  descriptionContainer: {
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
  },
  tripFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F5F5F5",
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
