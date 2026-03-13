import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const TRIPS_URL = `${BASE_URL}/trips`;
const PACKAGES_URL = `${BASE_URL}/packages`;
const BOOKINGS_URL = `${BASE_URL}/bookings`;
const MESSAGES_URL = `${BASE_URL}/messages`;

const TRANSPORT_MODES = ["plane", "train", "car", "bus", "ship", "other"];
const ITEM_TYPES = [
  "document",
  "parcel",
  "fragile",
  "electronics",
  "clothing",
  "food",
  "other",
];

export default function TripListScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showMatchingPackages, setShowMatchingPackages] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [trips, setTrips] = useState([]);
  const [matchingPackages, setMatchingPackages] = useState([]);
  const [filters, setFilters] = useState({
    date: "",
    originCity: "",
    destinationCity: "",
    itemType: "",
    transportMode: "",
  });

  useEffect(() => {
    if (userId) {
      fetchTrips();
      fetchMatchingPackages();
    }
  }, [userId, filters]);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.date) params.append("date", filters.date);
      if (filters.originCity) params.append("originCity", filters.originCity);
      if (filters.destinationCity)
        params.append("destinationCity", filters.destinationCity);
      if (filters.transportMode)
        params.append("transportMode", filters.transportMode);
      if (filters.itemType) params.append("itemType", filters.itemType);
      if (userId) params.append("userId", userId);

      const response = await axios.get(
        `${TRIPS_URL}/list?${params.toString()}`
      );
      setTrips(response.data.data);
    } catch (error) {
      console.error("Fetch trips error:", error);
      Alert.alert("Error", "Failed to load trips");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchMatchingPackages = async () => {
    try {
      const response = await axios.get(
        `${TRIPS_URL}/traveler/${userId}/matching-packages`
      );
      setMatchingPackages(response.data.data.matchingPackages || []);
    } catch (error) {
      console.error("Fetch matching packages error:", error);
    }
  };

  const fetchMatchingPackagesForTrip = async (tripId) => {
    try {
      const response = await axios.get(
        `${TRIPS_URL}/${tripId}/matching-packages`
      );
      setMatchingPackages(response.data.data.packages || []);
      setSelectedTrip(response.data.data.trip);
      setShowMatchingPackages(true);
    } catch (error) {
      console.error("Fetch matching packages for trip error:", error);
      Alert.alert("Error", "Failed to load matching packages");
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchTrips();
    fetchMatchingPackages();
  };

  const handleAcceptBookingRequest = async (packageId, tripId) => {
    try {
      // Find if there's a pending booking request
      const bookingResponse = await axios.get(
        `${BOOKINGS_URL}/traveler/${userId}?status=pending`
      );
      const pendingBookings = bookingResponse.data.data || [];

      const existingBooking = pendingBookings.find(
        (b) =>
          b.packageId?._id?.toString() === packageId ||
          b.packageId?.toString() === packageId
      );

      if (existingBooking) {
        // Accept the existing booking request
        await axios.patch(`${BOOKINGS_URL}/${existingBooking._id}/accept`, {
          userId,
        });
        Alert.alert("Success", "Booking request accepted!");
      } else {
        Alert.alert(
          "Info",
          "No pending booking request found. The sender needs to send a booking request first."
        );
      }
      fetchMatchingPackages();
    } catch (error) {
      console.error("Accept booking request error:", error);
      Alert.alert("Error", "Failed to accept booking request");
    }
  };

  const handleMessageSender = (packageData) => {
    // Navigate to messaging or create a booking request with message
    router.push({
      pathname: "/(main)/MessageScreen",
      params: {
        userId,
        receiverId: packageData.userId?._id || packageData.userId,
        packageId: packageData._id || packageData.id,
      },
    });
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
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading && trips.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Trip List & Matches</Text>
          <TouchableOpacity onPress={() => setShowFilters(true)}>
            <Ionicons name="filter" size={24} color="#000" />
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
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trip List & Matches</Text>
        <TouchableOpacity onPress={() => setShowFilters(true)}>
          <Ionicons name="filter" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Filter Bar */}
      {(filters.date ||
        filters.originCity ||
        filters.destinationCity ||
        filters.itemType ||
        filters.transportMode) && (
        <View style={styles.filterBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {filters.date && (
              <View style={styles.filterTag}>
                <Text style={styles.filterTagText}>Date: {filters.date}</Text>
                <TouchableOpacity
                  onPress={() => setFilters({ ...filters, date: "" })}
                >
                  <Ionicons name="close-circle" size={16} color="#666" />
                </TouchableOpacity>
              </View>
            )}
            {filters.originCity && (
              <View style={styles.filterTag}>
                <Text style={styles.filterTagText}>
                  From: {filters.originCity}
                </Text>
                <TouchableOpacity
                  onPress={() => setFilters({ ...filters, originCity: "" })}
                >
                  <Ionicons name="close-circle" size={16} color="#666" />
                </TouchableOpacity>
              </View>
            )}
            {filters.destinationCity && (
              <View style={styles.filterTag}>
                <Text style={styles.filterTagText}>
                  To: {filters.destinationCity}
                </Text>
                <TouchableOpacity
                  onPress={() => setFilters({ ...filters, destinationCity: "" })}
                >
                  <Ionicons name="close-circle" size={16} color="#666" />
                </TouchableOpacity>
              </View>
            )}
            {filters.transportMode && (
              <View style={styles.filterTag}>
                <Text style={styles.filterTagText}>
                  Mode: {filters.transportMode}
                </Text>
                <TouchableOpacity
                  onPress={() => setFilters({ ...filters, transportMode: "" })}
                >
                  <Ionicons name="close-circle" size={16} color="#666" />
                </TouchableOpacity>
              </View>
            )}
            {filters.itemType && (
              <View style={styles.filterTag}>
                <Text style={styles.filterTagText}>
                  Type: {filters.itemType}
                </Text>
                <TouchableOpacity
                  onPress={() => setFilters({ ...filters, itemType: "" })}
                >
                  <Ionicons name="close-circle" size={16} color="#666" />
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Matching Packages Section */}
        {matchingPackages.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Suggested Matches</Text>
              <Text style={styles.sectionSubtitle}>
                {matchingPackages.length} package{matchingPackages.length !== 1 ? "s" : ""} match your trips
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {matchingPackages.slice(0, 5).map((pkg, index) => (
                <TouchableOpacity
                  key={pkg._id || index}
                  style={styles.matchCard}
                  onPress={() =>
                    router.push({
                      pathname: "/(main)/ViewDetailsScreen",
                      params: {
                        packageId: pkg._id || pkg.id,
                      },
                    })
                  }
                >
                  <View style={styles.matchScoreBadge}>
                    <Ionicons name="star" size={12} color="#FFD700" />
                    <Text style={styles.matchScoreText}>
                      {pkg.matchScore}% match
                    </Text>
                  </View>
                  <Text style={styles.matchPackageName} numberOfLines={1}>
                    {pkg.packageName}
                  </Text>
                  <View style={styles.matchRoute}>
                    <Text style={styles.matchLocation} numberOfLines={1}>
                      {pkg.originAddress?.city || "Origin"}
                    </Text>
                    <Ionicons name="arrow-forward" size={12} color="#999" />
                    <Text style={styles.matchLocation} numberOfLines={1}>
                      {pkg.destinationAddress?.city || "Destination"}
                    </Text>
                  </View>
                  {pkg.compensation && (
                    <Text style={styles.matchReward}>
                      ${pkg.compensation.toFixed(2)}
                    </Text>
                  )}
                  {pkg.matchingTrip && (
                    <Text style={styles.matchTrip}>
                      Matches: {pkg.matchingTrip.tripName}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Trips List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Available Trips</Text>
          {trips.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="airplane-outline" size={64} color="#ccc" />
              <Text style={styles.emptyStateText}>No trips found</Text>
              <Text style={styles.emptyStateSubtext}>
                Try adjusting your filters or check back later
              </Text>
            </View>
          ) : (
            trips.map((trip, index) => (
              <TouchableOpacity
                key={trip._id || index}
                style={styles.tripCard}
                onPress={() => fetchMatchingPackagesForTrip(trip._id || trip.id)}
              >
                <View style={styles.tripCardHeader}>
                  <View style={styles.tripCardInfo}>
                    <Text style={styles.tripName}>{trip.tripName}</Text>
                    <View style={styles.tripRoute}>
                      <Ionicons name="location" size={14} color="#666" />
                      <Text style={styles.tripRouteText}>
                        {trip.originAddress?.city || "Origin"} →{" "}
                        {trip.destinationAddress?.city || "Destination"}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.tripStatusBadge}>
                    <Text style={styles.tripStatusText}>{trip.status}</Text>
                  </View>
                </View>

                <View style={styles.tripDetails}>
                  <View style={styles.tripDetailRow}>
                    <Ionicons name="calendar" size={16} color="#666" />
                    <Text style={styles.tripDetailText}>
                      {formatDate(trip.departureDate)}
                    </Text>
                  </View>
                  <View style={styles.tripDetailRow}>
                    <Ionicons name="airplane" size={16} color="#666" />
                    <Text style={styles.tripDetailText}>
                      {TRANSPORT_MODES.find((m) => m === trip.transportMode)?.toUpperCase() ||
                        trip.transportMode}
                    </Text>
                  </View>
                  {trip.availableSpace > 0 && (
                    <View style={styles.tripDetailRow}>
                      <Ionicons name="cube" size={16} color="#666" />
                      <Text style={styles.tripDetailText}>
                        {trip.availableSpace}L available
                      </Text>
                    </View>
                  )}
                  {trip.maxWeight && (
                    <View style={styles.tripDetailRow}>
                      <Ionicons name="scale" size={16} color="#666" />
                      <Text style={styles.tripDetailText}>
                        Max {trip.maxWeight}kg
                      </Text>
                    </View>
                  )}
                </View>

                {trip.acceptedItemTypes && trip.acceptedItemTypes.length > 0 && (
                  <View style={styles.itemTypesRow}>
                    {trip.acceptedItemTypes.slice(0, 3).map((type, idx) => (
                      <View key={idx} style={styles.itemTypeTag}>
                        <Text style={styles.itemTypeTagText}>
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </Text>
                      </View>
                    ))}
                    {trip.acceptedItemTypes.length > 3 && (
                      <Text style={styles.moreTypesText}>
                        +{trip.acceptedItemTypes.length - 3} more
                      </Text>
                    )}
                  </View>
                )}

                <View style={styles.tripActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => fetchMatchingPackagesForTrip(trip._id || trip.id)}
                  >
                    <Ionicons name="search" size={16} color="#373A5A" />
                    <Text style={styles.actionButtonText}>Find Matches</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() =>
                      router.push({
                        pathname: "/(main)/TripDetailsScreen",
                        params: { tripId: trip._id || trip.id, userId },
                      })
                    }
                  >
                    <Text style={styles.actionButtonText}>View Details</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Filters Modal */}
      <Modal
        visible={showFilters}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Trips</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Date</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="YYYY-MM-DD"
                  value={filters.date}
                  onChangeText={(text) => setFilters({ ...filters, date: text })}
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Origin City</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Enter origin city"
                  value={filters.originCity}
                  onChangeText={(text) =>
                    setFilters({ ...filters, originCity: text })
                  }
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Destination City</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Enter destination city"
                  value={filters.destinationCity}
                  onChangeText={(text) =>
                    setFilters({ ...filters, destinationCity: text })
                  }
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Transport Mode</Text>
                <View style={styles.filterChips}>
                  {TRANSPORT_MODES.map((mode) => (
                    <TouchableOpacity
                      key={mode}
                      style={[
                        styles.filterChip,
                        filters.transportMode === mode &&
                          styles.filterChipActive,
                      ]}
                      onPress={() =>
                        setFilters({
                          ...filters,
                          transportMode:
                            filters.transportMode === mode ? "" : mode,
                        })
                      }
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          filters.transportMode === mode &&
                            styles.filterChipTextActive,
                        ]}
                      >
                        {mode.charAt(0).toUpperCase() + mode.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Item Type</Text>
                <View style={styles.filterChips}>
                  {ITEM_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.filterChip,
                        filters.itemType === type && styles.filterChipActive,
                      ]}
                      onPress={() =>
                        setFilters({
                          ...filters,
                          itemType: filters.itemType === type ? "" : type,
                        })
                      }
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          filters.itemType === type &&
                            styles.filterChipTextActive,
                        ]}
                      >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity
                style={styles.applyButton}
                onPress={() => {
                  setShowFilters(false);
                  fetchTrips();
                }}
              >
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Matching Packages Modal */}
      <Modal
        visible={showMatchingPackages}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowMatchingPackages(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Matching Packages
                {selectedTrip && ` for ${selectedTrip.tripName}`}
              </Text>
              <TouchableOpacity onPress={() => setShowMatchingPackages(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {matchingPackages.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="cube-outline" size={64} color="#ccc" />
                  <Text style={styles.emptyStateText}>
                    No matching packages found
                  </Text>
                </View>
              ) : (
                matchingPackages.map((pkg, index) => (
                  <View key={pkg._id || index} style={styles.packageCard}>
                    <View style={styles.packageHeader}>
                      <View style={styles.packageInfo}>
                        <Text style={styles.packageName}>{pkg.packageName}</Text>
                        <View style={styles.matchScoreBadge}>
                          <Ionicons name="star" size={12} color="#FFD700" />
                          <Text style={styles.matchScoreText}>
                            {pkg.matchScore}% match
                          </Text>
                        </View>
                      </View>
                      {pkg.compensation && (
                        <Text style={styles.packageReward}>
                          ${pkg.compensation.toFixed(2)}
                        </Text>
                      )}
                    </View>

                    <View style={styles.packageRoute}>
                      <Text style={styles.packageLocation}>
                        {pkg.originAddress?.city || "Origin"}
                      </Text>
                      <Ionicons name="arrow-forward" size={16} color="#999" />
                      <Text style={styles.packageLocation}>
                        {pkg.destinationAddress?.city || "Destination"}
                      </Text>
                    </View>

                    {pkg.weight && (
                      <Text style={styles.packageDetail}>
                        Weight: {pkg.weight} kg
                      </Text>
                    )}
                    {pkg.packageType && (
                      <Text style={styles.packageDetail}>
                        Type: {pkg.packageType}
                      </Text>
                    )}

                    <View style={styles.packageActions}>
                      <TouchableOpacity
                        style={[styles.packageActionButton, styles.viewButton]}
                        onPress={() => {
                          setShowMatchingPackages(false);
                          router.push({
                            pathname: "/(main)/ViewDetailsScreen",
                            params: {
                              packageId: pkg._id || pkg.id,
                            },
                          });
                        }}
                      >
                        <Ionicons name="eye" size={16} color="#373A5A" />
                        <Text style={styles.viewButtonText}>View Details</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.packageActionButton,
                          styles.messageButton,
                        ]}
                        onPress={() => handleMessageSender(pkg)}
                      >
                        <Ionicons name="chatbubble" size={16} color="#fff" />
                        <Text style={styles.messageButtonText}>Message</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.packageActionButton,
                          styles.acceptButton,
                        ]}
                        onPress={() =>
                          handleAcceptBookingRequest(
                            pkg._id || pkg.id,
                            selectedTrip?._id || selectedTrip?.id
                          )
                        }
                      >
                        <Ionicons name="checkmark" size={16} color="#fff" />
                        <Text style={styles.acceptButtonText}>Accept</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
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
  filterBar: {
    backgroundColor: "#fff",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  filterTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    gap: 6,
  },
  filterTagText: {
    fontSize: 12,
    color: "#666",
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: "#666",
  },
  matchCard: {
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
  matchScoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF9E6",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginBottom: 8,
    gap: 4,
  },
  matchScoreText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#FFA500",
  },
  matchPackageName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 8,
  },
  matchRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 8,
  },
  matchLocation: {
    fontSize: 12,
    color: "#666",
    flex: 1,
  },
  matchReward: {
    fontSize: 16,
    fontWeight: "700",
    color: "#4CAF50",
    marginTop: 4,
  },
  matchTrip: {
    fontSize: 10,
    color: "#999",
    marginTop: 4,
    fontStyle: "italic",
  },
  tripCard: {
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
  tripCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  tripCardInfo: {
    flex: 1,
  },
  tripName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  tripRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tripRouteText: {
    fontSize: 14,
    color: "#666",
  },
  tripStatusBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  tripStatusText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#4CAF50",
    textTransform: "capitalize",
  },
  tripDetails: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 12,
  },
  tripDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tripDetailText: {
    fontSize: 12,
    color: "#666",
  },
  itemTypesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  itemTypeTag: {
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  itemTypeTagText: {
    fontSize: 10,
    color: "#666",
  },
  moreTypesText: {
    fontSize: 10,
    color: "#999",
    fontStyle: "italic",
  },
  tripActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingVertical: 10,
    gap: 6,
  },
  actionButtonText: {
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
  filterSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  filterInput: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#000",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  filterChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  filterChipActive: {
    backgroundColor: "#373A5A",
    borderColor: "#373A5A",
  },
  filterChipText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "#fff",
  },
  applyButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    margin: 20,
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  packageCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 20,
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
  packageReward: {
    fontSize: 18,
    fontWeight: "700",
    color: "#4CAF50",
  },
  packageRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  packageLocation: {
    fontSize: 14,
    color: "#666",
  },
  packageDetail: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  packageActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  packageActionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    paddingVertical: 10,
    gap: 6,
  },
  viewButton: {
    backgroundColor: "#f5f5f5",
  },
  viewButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#373A5A",
  },
  messageButton: {
    backgroundColor: "#2196F3",
  },
  messageButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },
  acceptButton: {
    backgroundColor: "#4CAF50",
  },
  acceptButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },
});
