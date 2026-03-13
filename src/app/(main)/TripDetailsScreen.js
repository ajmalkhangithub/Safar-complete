import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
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

export default function TripDetailsScreen() {
  const router = useRouter();
  const { tripId, userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [tripData, setTripData] = useState(null);
  const [travelerData, setTravelerData] = useState(null);
  const [matchingPackages, setMatchingPackages] = useState([]);
  const [loadingPackages, setLoadingPackages] = useState(false);

  useEffect(() => {
    if (tripId && userId) {
      fetchTripDetails();
    } else {
      Alert.alert("Error", "Trip ID and User ID are required");
      router.back();
    }
  }, [tripId, userId]);

  useEffect(() => {
    if (tripData) {
      fetchMatchingPackages();
    }
  }, [tripData]);

  const fetchTripDetails = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${TRIPS_URL}/${tripId}`);
      const trip = response.data.data;
      setTripData(trip);
      
      // Extract traveler data
      if (trip.userId) {
        setTravelerData({
          name: trip.userId.name || "Traveler",
          email: trip.userId.email || "",
          phone: trip.userId.phone || "",
        });
      }
    } catch (error) {
      console.error("Fetch trip details error:", error);
      Alert.alert("Error", "Failed to load trip details");
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const fetchMatchingPackages = async () => {
    if (!tripData) return; // Wait for trip data to be loaded
    
    try {
      setLoadingPackages(true);
      // Fetch sender's packages - use user endpoint to get all fields
      const response = await axios.get(`${PACKAGES_URL}/user/${userId}`);
      const allPackages = response.data.data || [];
      
      // Filter packages that match the trip's route and date
      const matching = allPackages.filter((pkg) => {
        // Get full package details if needed
        const pkgOrigin = pkg.originAddress?.city || "";
        const pkgDest = pkg.destinationAddress?.city || "";
        const tripOrigin = tripData?.originAddress?.city?.toLowerCase() || "";
        const tripDest = tripData?.destinationAddress?.city?.toLowerCase() || "";
        
        const matchesOrigin = pkgOrigin.toLowerCase() === tripOrigin;
        const matchesDestination = pkgDest.toLowerCase() === tripDest;
        
        // Date matching - package should be deliverable before or on trip departure
        const matchesDate = 
          tripData?.departureDate && 
          (!pkg.estimatedDeliveryDate || 
           new Date(pkg.estimatedDeliveryDate) <= new Date(tripData.departureDate));
        
        return matchesOrigin && matchesDestination && matchesDate;
      });
      
      setMatchingPackages(matching);
    } catch (error) {
      console.error("Fetch matching packages error:", error);
      // Don't show error, just set empty array
      setMatchingPackages([]);
    } finally {
      setLoadingPackages(false);
    }
  };

  const handleSendBookingRequest = (packageId) => {
    router.push({
      pathname: "/(main)/BookingRequestScreen",
      params: { userId, packageId, tripId },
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

  const getStatusColor = (status) => {
    const statusMap = {
      planned: "#4CAF50",
      in_progress: "#2196F3",
      completed: "#9E9E9E",
      cancelled: "#F44336",
    };
    return statusMap[status] || "#666";
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Trip Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
          <Text style={styles.loadingText}>Loading trip details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!tripData) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Trip Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#F44336" />
          <Text style={styles.errorText}>Trip not found</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchTripDetails}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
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
        <Text style={styles.headerTitle}>Trip Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Trip Status Badge */}
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(tripData.status) + "20" },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(tripData.status) },
              ]}
            >
              {tripData.status?.toUpperCase() || "PLANNED"}
            </Text>
          </View>
        </View>

        {/* Trip Name */}
        <View style={styles.section}>
          <Text style={styles.tripName}>{tripData.tripName || "Trip"}</Text>
        </View>

        {/* Traveler Profile */}
        {travelerData && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Traveler</Text>
            <View style={styles.profileCard}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={32} color="#fff" />
                </View>
              </View>
              <Text style={styles.profileName}>{travelerData.name}</Text>
              {travelerData.email && (
                <Text style={styles.profileDetail}>
                  <Ionicons name="mail" size={14} color="#666" /> {travelerData.email}
                </Text>
              )}
              {travelerData.phone && (
                <Text style={styles.profileDetail}>
                  <Ionicons name="call" size={14} color="#666" /> {travelerData.phone}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Trip Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trip Information</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Ionicons name="location" size={20} color="#373A5A" />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Origin</Text>
                <Text style={styles.detailValue}>
                  {tripData.originAddress?.city || "N/A"}
                  {tripData.originAddress?.street && (
                    <Text style={styles.detailSubtext}>
                      {"\n" + tripData.originAddress.street}
                    </Text>
                  )}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Ionicons name="location" size={20} color="#373A5A" />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Destination</Text>
                <Text style={styles.detailValue}>
                  {tripData.destinationAddress?.city || "N/A"}
                  {tripData.destinationAddress?.street && (
                    <Text style={styles.detailSubtext}>
                      {"\n" + tripData.destinationAddress.street}
                    </Text>
                  )}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Ionicons name="calendar" size={20} color="#373A5A" />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Departure Date</Text>
                <Text style={styles.detailValue}>
                  {formatDate(tripData.departureDate)}
                </Text>
              </View>
            </View>

            {tripData.arrivalDate && (
              <View style={styles.detailRow}>
                <View style={styles.detailIcon}>
                  <Ionicons name="calendar-outline" size={20} color="#373A5A" />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Arrival Date</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(tripData.arrivalDate)}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Ionicons name="airplane" size={20} color="#373A5A" />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Transport Mode</Text>
                <Text style={styles.detailValue}>
                  {tripData.transportMode
                    ? tripData.transportMode.charAt(0).toUpperCase() +
                      tripData.transportMode.slice(1)
                    : "N/A"}
                </Text>
              </View>
            </View>

            {tripData.maxWeight && (
              <View style={styles.detailRow}>
                <View style={styles.detailIcon}>
                  <Ionicons name="scale" size={20} color="#373A5A" />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Max Weight</Text>
                  <Text style={styles.detailValue}>
                    {tripData.maxWeight} kg
                  </Text>
                </View>
              </View>
            )}

            {tripData.acceptedItemTypes &&
              tripData.acceptedItemTypes.length > 0 && (
                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Ionicons name="cube" size={20} color="#373A5A" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Accepted Item Types</Text>
                    <View style={styles.itemTypesContainer}>
                      {tripData.acceptedItemTypes.map((type, index) => (
                        <View key={index} style={styles.itemTypeTag}>
                          <Text style={styles.itemTypeText}>
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              )}

            {tripData.description && (
              <View style={styles.detailRow}>
                <View style={styles.detailIcon}>
                  <Ionicons name="document-text" size={20} color="#373A5A" />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Description</Text>
                  <Text style={styles.detailValue}>{tripData.description}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Matching Packages Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Matching Packages</Text>
            <TouchableOpacity
              onPress={() => {
                router.push({
                  pathname: "/(main)/PostPackageRequestScreen",
                  params: { userId, tripId },
                });
              }}
            >
              <Text style={styles.createPackageText}>Create New</Text>
            </TouchableOpacity>
          </View>

          {loadingPackages ? (
            <View style={styles.loadingPackagesContainer}>
              <ActivityIndicator size="small" color="#373A5A" />
              <Text style={styles.loadingPackagesText}>
                Loading your packages...
              </Text>
            </View>
          ) : matchingPackages.length > 0 ? (
            matchingPackages.map((pkg, index) => (
              <TouchableOpacity
                key={pkg._id || index}
                style={styles.packageCard}
                onPress={() => handleSendBookingRequest(pkg._id)}
              >
                <View style={styles.packageHeader}>
                  <View style={styles.packageInfo}>
                    <Text style={styles.packageName}>{pkg.packageName}</Text>
                    <Text style={styles.packageRoute}>
                      {pkg.originAddress?.city || "Origin"} →{" "}
                      {pkg.destinationAddress?.city || "Destination"}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.packageStatusBadge,
                      {
                        backgroundColor:
                          getStatusColor(pkg.status || "pending") + "20",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.packageStatusText,
                        { color: getStatusColor(pkg.status || "pending") },
                      ]}
                    >
                      {pkg.status?.toUpperCase() || "PENDING"}
                    </Text>
                  </View>
                </View>
                {pkg.compensation && (
                  <Text style={styles.packageCompensation}>
                    Compensation: ${pkg.compensation.toFixed(2)}
                  </Text>
                )}
                <TouchableOpacity
                  style={styles.sendRequestButton}
                  onPress={() => handleSendBookingRequest(pkg._id)}
                >
                  <Ionicons name="send" size={16} color="#fff" />
                  <Text style={styles.sendRequestButtonText}>
                    Send Booking Request
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyPackagesContainer}>
              <Ionicons name="cube-outline" size={48} color="#ccc" />
              <Text style={styles.emptyPackagesText}>
                No matching packages found
              </Text>
              <Text style={styles.emptyPackagesSubtext}>
                Create a new package request to send a booking request for this
                trip
              </Text>
              <TouchableOpacity
                style={styles.createPackageButton}
                onPress={() => {
                  router.push({
                    pathname: "/(main)/PostPackageRequestScreen",
                    params: { userId, tripId },
                  });
                }}
              >
                <Ionicons name="add-circle" size={20} color="#fff" />
                <Text style={styles.createPackageButtonText}>
                  Create Package Request
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={{ height: 100 }} />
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
    borderBottomColor: "#eee",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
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
  statusContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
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
  tripName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
    marginBottom: 8,
  },
  profileCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#373A5A",
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 8,
  },
  profileDetail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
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
    alignItems: "flex-start",
    marginBottom: 16,
  },
  detailIcon: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: "#000",
    fontWeight: "500",
  },
  detailSubtext: {
    fontSize: 12,
    color: "#666",
    fontWeight: "400",
  },
  itemTypesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  itemTypeTag: {
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  itemTypeText: {
    fontSize: 12,
    color: "#2196F3",
    fontWeight: "500",
  },
  createPackageText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
  },
  loadingPackagesContainer: {
    alignItems: "center",
    paddingVertical: 20,
  },
  loadingPackagesText: {
    marginTop: 8,
    fontSize: 14,
    color: "#666",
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
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  packageRoute: {
    fontSize: 12,
    color: "#666",
  },
  packageStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  packageStatusText: {
    fontSize: 10,
    fontWeight: "600",
  },
  packageCompensation: {
    fontSize: 14,
    color: "#4CAF50",
    fontWeight: "600",
    marginBottom: 12,
  },
  sendRequestButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
  },
  sendRequestButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyPackagesContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyPackagesText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyPackagesSubtext: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
    marginBottom: 24,
  },
  createPackageButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    gap: 8,
  },
  createPackageButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
