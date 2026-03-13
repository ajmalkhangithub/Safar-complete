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
  Modal,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/packages";

export default function PackageRequestsListScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showMatchingTrips, setShowMatchingTrips] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [matchingTrips, setMatchingTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(false);

  const [packageRequests, setPackageRequests] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    pages: 0,
  });

  // Filter states
  const [filters, setFilters] = useState({
    status: "all",
    location: "",
    minCompensation: "",
    maxCompensation: "",
    dateFrom: "",
    dateTo: "",
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  useEffect(() => {
    fetchPackageRequests();
  }, [filters]);

  const fetchPackageRequests = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (filters.status !== "all") params.append("status", filters.status);
      if (filters.location) params.append("location", filters.location);
      if (filters.minCompensation) params.append("minCompensation", filters.minCompensation);
      if (filters.maxCompensation) params.append("maxCompensation", filters.maxCompensation);
      if (filters.dateFrom) params.append("dateFrom", filters.dateFrom);
      if (filters.dateTo) params.append("dateTo", filters.dateTo);
      params.append("sortBy", filters.sortBy);
      params.append("sortOrder", filters.sortOrder);
      params.append("page", pagination.page.toString());
      params.append("limit", pagination.limit.toString());

      const response = await axios.get(`${BASE_URL}/requests?${params.toString()}`);
      
      setPackageRequests(response.data.data.packages);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error("Fetch package requests error:", error);
      Alert.alert("Error", "Failed to load package requests");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchPackageRequests();
  };

  const fetchMatchingTrips = async (packageId) => {
    try {
      setLoadingTrips(true);
      const response = await axios.get(`${BASE_URL}/${packageId}/matching-trips`);
      setMatchingTrips(response.data.data.trips);
      setShowMatchingTrips(true);
    } catch (error) {
      console.error("Fetch matching trips error:", error);
      Alert.alert("Error", "Failed to load matching trips");
    } finally {
      setLoadingTrips(false);
    }
  };

  const handleViewMatches = (pkg) => {
    setSelectedPackage(pkg);
    fetchMatchingTrips(pkg._id || pkg.id);
  };

  const handleSendBookingRequest = (tripId) => {
    if (!selectedPackage) return;

    // Navigate to BookingRequestScreen
    router.push({
      pathname: "/(main)/BookingRequestScreen",
      params: {
        userId,
        packageId: selectedPackage._id || selectedPackage.id,
        tripId,
      },
    });
    setShowMatchingTrips(false);
    setSelectedPackage(null);
  };

  const handleMessage = (travelerId, travelerName) => {
    // Navigate to message screen
    router.push({
      pathname: "/(main)/MessageScreen",
      params: { userId, recipientId: travelerId, recipientName: travelerName },
    });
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

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const applyFilters = () => {
    setPagination({ ...pagination, page: 1 });
    setShowFilters(false);
    fetchPackageRequests();
  };

  const resetFilters = () => {
    setFilters({
      status: "all",
      location: "",
      minCompensation: "",
      maxCompensation: "",
      dateFrom: "",
      dateTo: "",
      sortBy: "createdAt",
      sortOrder: "desc",
    });
    setPagination({ ...pagination, page: 1 });
  };

  if (loading && packageRequests.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Package Requests</Text>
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
        <Text style={styles.headerTitle}>Package Requests</Text>
        <TouchableOpacity onPress={() => setShowFilters(true)}>
          <Ionicons name="filter" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Filter Bar */}
      {(filters.status !== "all" ||
        filters.location ||
        filters.minCompensation ||
        filters.maxCompensation) && (
        <View style={styles.filterBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {filters.status !== "all" && (
              <View style={styles.filterTag}>
                <Text style={styles.filterTagText}>Status: {filters.status}</Text>
              </View>
            )}
            {filters.location && (
              <View style={styles.filterTag}>
                <Text style={styles.filterTagText}>Location: {filters.location}</Text>
              </View>
            )}
            {(filters.minCompensation || filters.maxCompensation) && (
              <View style={styles.filterTag}>
                <Text style={styles.filterTagText}>
                  ${filters.minCompensation || "0"} - ${filters.maxCompensation || "∞"}
                </Text>
              </View>
            )}
            <TouchableOpacity onPress={resetFilters} style={styles.clearFiltersButton}>
              <Text style={styles.clearFiltersText}>Clear All</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {packageRequests.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="cube-outline" size={64} color="#ccc" />
            <Text style={styles.emptyStateText}>No package requests found</Text>
            <Text style={styles.emptyStateSubtext}>
              Try adjusting your filters or check back later
            </Text>
          </View>
        ) : (
          packageRequests.map((pkg, index) => (
            <View key={pkg._id || pkg.id || index} style={styles.packageCard}>
              {/* Package Header */}
              <View style={styles.packageHeader}>
                <View style={styles.packageTitleRow}>
                  <Text style={styles.packageName} numberOfLines={1}>
                    {pkg.packageName}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(pkg.status) },
                    ]}
                  >
                    <Text style={styles.statusText}>{pkg.status}</Text>
                  </View>
                </View>
                {pkg.compensation && (
                  <Text style={styles.compensation}>
                    ${pkg.compensation.toFixed(2)}
                  </Text>
                )}
              </View>

              {/* Package Details */}
              {pkg.description && (
                <Text style={styles.description} numberOfLines={2}>
                  {pkg.description}
                </Text>
              )}

              {/* Location Info */}
              <View style={styles.locationRow}>
                <View style={styles.locationItem}>
                  <Ionicons name="location" size={16} color="#666" />
                  <Text style={styles.locationText} numberOfLines={1}>
                    {pkg.originAddress?.city || pkg.originAddress?.street || "Origin"}
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={16} color="#999" />
                <View style={styles.locationItem}>
                  <Ionicons name="location" size={16} color="#666" />
                  <Text style={styles.locationText} numberOfLines={1}>
                    {pkg.destinationAddress?.city ||
                      pkg.destinationAddress?.street ||
                      "Destination"}
                  </Text>
                </View>
              </View>

              {/* Package Info Row */}
              <View style={styles.infoRow}>
                {pkg.packageType && (
                  <View style={styles.infoTag}>
                    <Ionicons name="cube" size={14} color="#666" />
                    <Text style={styles.infoTagText}>{pkg.packageType}</Text>
                  </View>
                )}
                {pkg.weight && (
                  <View style={styles.infoTag}>
                    <Ionicons name="scale" size={14} color="#666" />
                    <Text style={styles.infoTagText}>{pkg.weight} kg</Text>
                  </View>
                )}
                {pkg.estimatedDeliveryDate && (
                  <View style={styles.infoTag}>
                    <Ionicons name="calendar" size={14} color="#666" />
                    <Text style={styles.infoTagText}>
                      {formatDate(pkg.estimatedDeliveryDate)}
                    </Text>
                  </View>
                )}
              </View>

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.matchButton]}
                  onPress={() => handleViewMatches(pkg)}
                >
                  <Ionicons name="search" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Find Matches</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.viewButton]}
                  onPress={() =>
                    router.push({
                      pathname: "/(main)/ViewDetailsScreen",
                      params: { packageId: pkg._id || pkg.id },
                    })
                  }
                >
                  <Text style={[styles.actionButtonText, { color: "#373A5A" }]}>
                    View Details
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <View style={styles.pagination}>
            <TouchableOpacity
              style={[
                styles.paginationButton,
                pagination.page === 1 && styles.paginationButtonDisabled,
              ]}
              onPress={() => {
                if (pagination.page > 1) {
                  setPagination({ ...pagination, page: pagination.page - 1 });
                }
              }}
              disabled={pagination.page === 1}
            >
              <Text style={styles.paginationButtonText}>Previous</Text>
            </TouchableOpacity>
            <Text style={styles.paginationText}>
              Page {pagination.page} of {pagination.pages}
            </Text>
            <TouchableOpacity
              style={[
                styles.paginationButton,
                pagination.page === pagination.pages &&
                  styles.paginationButtonDisabled,
              ]}
              onPress={() => {
                if (pagination.page < pagination.pages) {
                  setPagination({ ...pagination, page: pagination.page + 1 });
                }
              }}
              disabled={pagination.page === pagination.pages}
            >
              <Text style={styles.paginationButtonText}>Next</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Filters Modal */}
      <Modal
        visible={showFilters}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filters</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Status Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Status</Text>
                <View style={styles.filterOptions}>
                  {["all", "pending", "confirmed"].map((status) => (
                    <TouchableOpacity
                      key={status}
                      style={[
                        styles.filterOption,
                        filters.status === status && styles.filterOptionActive,
                      ]}
                      onPress={() => setFilters({ ...filters, status })}
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          filters.status === status &&
                            styles.filterOptionTextActive,
                        ]}
                      >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Location Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Location</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="City or address"
                  value={filters.location}
                  onChangeText={(text) =>
                    setFilters({ ...filters, location: text })
                  }
                  placeholderTextColor="#999"
                />
              </View>

              {/* Compensation Range */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Compensation Range</Text>
                <View style={styles.rangeInputs}>
                  <TextInput
                    style={[styles.filterInput, { flex: 1, marginRight: 8 }]}
                    placeholder="Min $"
                    value={filters.minCompensation}
                    onChangeText={(text) =>
                      setFilters({ ...filters, minCompensation: text })
                    }
                    keyboardType="numeric"
                    placeholderTextColor="#999"
                  />
                  <TextInput
                    style={[styles.filterInput, { flex: 1, marginLeft: 8 }]}
                    placeholder="Max $"
                    value={filters.maxCompensation}
                    onChangeText={(text) =>
                      setFilters({ ...filters, maxCompensation: text })
                    }
                    keyboardType="numeric"
                    placeholderTextColor="#999"
                  />
                </View>
              </View>

              {/* Sort Options */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Sort By</Text>
                <View style={styles.filterOptions}>
                  {[
                    { value: "createdAt", label: "Date" },
                    { value: "compensation", label: "Compensation" },
                    { value: "estimatedDeliveryDate", label: "Delivery Date" },
                  ].map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.filterOption,
                        filters.sortBy === option.value &&
                          styles.filterOptionActive,
                      ]}
                      onPress={() =>
                        setFilters({ ...filters, sortBy: option.value })
                      }
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          filters.sortBy === option.value &&
                            styles.filterOptionTextActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Sort Order */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Order</Text>
                <View style={styles.filterOptions}>
                  {["asc", "desc"].map((order) => (
                    <TouchableOpacity
                      key={order}
                      style={[
                        styles.filterOption,
                        filters.sortOrder === order &&
                          styles.filterOptionActive,
                      ]}
                      onPress={() =>
                        setFilters({ ...filters, sortOrder: order })
                      }
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          filters.sortOrder === order &&
                            styles.filterOptionTextActive,
                        ]}
                      >
                        {order === "asc" ? "Ascending" : "Descending"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={resetFilters}
              >
                <Text style={styles.modalButtonTextSecondary}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={applyFilters}
              >
                <Text style={styles.modalButtonTextPrimary}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Matching Trips Modal */}
      <Modal
        visible={showMatchingTrips}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowMatchingTrips(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Matching Trips</Text>
              <TouchableOpacity onPress={() => setShowMatchingTrips(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            {loadingTrips ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#373A5A" />
              </View>
            ) : matchingTrips.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="airplane-outline" size={64} color="#ccc" />
                <Text style={styles.emptyStateText}>No matching trips found</Text>
                <Text style={styles.emptyStateSubtext}>
                  Try adjusting your package details or check back later
                </Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {matchingTrips.map((trip, index) => (
                  <View key={trip._id || trip.id || index} style={styles.tripCard}>
                    <View style={styles.tripHeader}>
                      <Text style={styles.tripName}>{trip.tripName}</Text>
                      <View style={styles.matchScoreBadge}>
                        <Text style={styles.matchScoreText}>
                          {trip.matchScore}% Match
                        </Text>
                      </View>
                    </View>

                    <View style={styles.locationRow}>
                      <View style={styles.locationItem}>
                        <Ionicons name="location" size={14} color="#666" />
                        <Text style={styles.locationTextSmall}>
                          {trip.originAddress?.city || "Origin"}
                        </Text>
                      </View>
                      <Ionicons name="arrow-forward" size={14} color="#999" />
                      <View style={styles.locationItem}>
                        <Ionicons name="location" size={14} color="#666" />
                        <Text style={styles.locationTextSmall}>
                          {trip.destinationAddress?.city || "Destination"}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.tripInfoRow}>
                      <View style={styles.tripInfoItem}>
                        <Ionicons name="calendar" size={14} color="#666" />
                        <Text style={styles.tripInfoText}>
                          {formatDate(trip.departureDate)}
                        </Text>
                      </View>
                      {trip.travelerRating > 0 && (
                        <View style={styles.tripInfoItem}>
                          <Ionicons name="star" size={14} color="#FFD700" />
                          <Text style={styles.tripInfoText}>
                            {trip.travelerRating.toFixed(1)}
                          </Text>
                        </View>
                      )}
                      {trip.maxWeight && (
                        <View style={styles.tripInfoItem}>
                          <Ionicons name="cube" size={14} color="#666" />
                          <Text style={styles.tripInfoText}>
                            Up to {trip.maxWeight} kg
                          </Text>
                        </View>
                      )}
                    </View>

                    {!trip.canCarry && (
                      <View style={styles.warningBadge}>
                        <Ionicons name="warning" size={14} color="#FFA500" />
                        <Text style={styles.warningText}>
                          May exceed weight capacity
                        </Text>
                      </View>
                    )}

                    <View style={styles.tripActions}>
                      <TouchableOpacity
                        style={[styles.tripActionButton, styles.messageButton]}
                        onPress={() =>
                          handleMessage(
                            trip.userId?._id || trip.userId,
                            trip.userId?.name || "Traveler"
                          )
                        }
                      >
                        <Ionicons name="chatbubble" size={16} color="#373A5A" />
                        <Text style={styles.tripActionText}>Message</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.tripActionButton, styles.bookButton]}
                        onPress={() => handleSendBookingRequest(trip._id || trip.id)}
                      >
                        <Ionicons name="checkmark-circle" size={16} color="#fff" />
                        <Text style={[styles.tripActionText, { color: "#fff" }]}>
                          Book Trip
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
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
  filterBar: {
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  filterTag: {
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  filterTagText: {
    fontSize: 12,
    color: "#1976d2",
    fontWeight: "500",
  },
  clearFiltersButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearFiltersText: {
    fontSize: 12,
    color: "#f44336",
    fontWeight: "500",
  },
  packageCard: {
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
  packageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  packageTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
  },
  packageName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#fff",
    textTransform: "uppercase",
  },
  compensation: {
    fontSize: 16,
    fontWeight: "700",
    color: "#4CAF50",
  },
  description: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 20,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  locationItem: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  locationText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 6,
  },
  locationTextSmall: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
  },
  infoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 12,
  },
  infoTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 4,
  },
  infoTagText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
  },
  actionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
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
  matchButton: {
    backgroundColor: "#373A5A",
  },
  viewButton: {
    backgroundColor: "#f5f5f5",
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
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
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  paginationButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#373A5A",
  },
  paginationButtonDisabled: {
    backgroundColor: "#ccc",
  },
  paginationButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  paginationText: {
    fontSize: 14,
    color: "#666",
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
    maxHeight: "90%",
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
  },
  filterSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  filterInput: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#000",
  },
  rangeInputs: {
    flexDirection: "row",
  },
  filterOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  filterOptionActive: {
    backgroundColor: "#373A5A",
    borderColor: "#373A5A",
  },
  filterOptionText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  filterOptionTextActive: {
    color: "#fff",
  },
  modalButtons: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  modalButtonPrimary: {
    backgroundColor: "#373A5A",
  },
  modalButtonSecondary: {
    backgroundColor: "#f5f5f5",
  },
  modalButtonTextPrimary: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  modalButtonTextSecondary: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  tripCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  tripHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  tripName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    flex: 1,
  },
  matchScoreBadge: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  matchScoreText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },
  tripInfoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
    gap: 12,
  },
  tripInfoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tripInfoText: {
    fontSize: 12,
    color: "#666",
  },
  warningBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF3E0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
    gap: 4,
  },
  warningText: {
    fontSize: 12,
    color: "#FFA500",
  },
  tripActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  tripActionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  messageButton: {
    backgroundColor: "#f5f5f5",
  },
  bookButton: {
    backgroundColor: "#373A5A",
  },
  tripActionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
});
