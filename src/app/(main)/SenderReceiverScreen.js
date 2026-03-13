import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";
import styles from "../../styles/SenderReceiverStyles";

const BASE_URL = "http://192.168.100.8:5000/api/packages";

export default function SenderReceiverScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackedPackage, setTrackedPackage] = useState(null);
  const [recentDeliveries, setRecentDeliveries] = useState([]);
  const [recentPackages, setRecentPackages] = useState([]);
  const [loadingDeliveries, setLoadingDeliveries] = useState(false);
  const [loadingPackages, setLoadingPackages] = useState(false);

  // Fetch recent deliveries on component mount
  useEffect(() => {
    if (userId) {
      fetchRecentDeliveries();
      fetchRecentPackages();
    }
  }, [userId]);

  // Fetch recent deliveries
  const fetchRecentDeliveries = async () => {
    if (!userId) return;
    setLoadingDeliveries(true);
    try {
      const response = await axios.get(`${BASE_URL}/deliveries/${userId}?limit=1`);
      setRecentDeliveries(response.data?.data || []);
    } catch (error) {
      console.error("Error fetching recent deliveries:", error);
      // Don't show error alert, just log it
    } finally {
      setLoadingDeliveries(false);
    }
  };

  // Fetch recent packages
  const fetchRecentPackages = async () => {
    if (!userId) return;
    setLoadingPackages(true);
    try {
      const response = await axios.get(`${BASE_URL}/packages/${userId}?limit=10`);
      setRecentPackages(response.data?.data || []);
    } catch (error) {
      console.error("Error fetching recent packages:", error);
      // Don't show error alert, just log it
    } finally {
      setLoadingPackages(false);
    }
  };

  // Handle package tracking
  const handleTrackPackage = async () => {
    if (!trackingNumber.trim()) {
      Alert.alert("Error", "Please enter a tracking number");
      return;
    }

    setTrackingLoading(true);
    setTrackedPackage(null);
    try {
      const response = await axios.get(`${BASE_URL}/track/${trackingNumber.trim()}`);
      setTrackedPackage(response.data?.data);
      Alert.alert("Success", "Package found!");
    } catch (error) {
      console.error("Track package error:", error);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Package not found. Please check your tracking number."
      );
      setTrackedPackage(null);
    } finally {
      setTrackingLoading(false);
    }
  };

  // Format status for display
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

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Format address
  const formatAddress = (address) => {
    if (!address) return "";
    const parts = [];
    if (address.street) parts.push(address.street);
    if (address.city) parts.push(address.city);
    if (address.state) parts.push(address.state);
    if (address.country) parts.push(address.country);
    return parts.join(", ");
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.locationContainer}>
          <Ionicons name="location" size={16} color="#666" />
          <Text style={styles.locationLabel}>Your location</Text>
        </View>
        <Text style={styles.location}>California, United State</Text>
      </View>

      {/* Scrollable Content */}
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
        {/* Track Your Package Section */}
        <View style={styles.trackingContainer}>
          <Text style={styles.trackingLabel}>Track your package</Text>
          <Text style={{ fontSize: 12, color: "#999", marginBottom: 12 }}>
            Please order your tracking number
          </Text>
          <View style={styles.inputContainer}>
            <TextInput
              placeholder="Tracking Number"
              value={trackingNumber}
              onChangeText={setTrackingNumber}
              style={styles.trackingInput}
              placeholderTextColor="#ccc"
              onSubmitEditing={handleTrackPackage}
            />
            <TouchableOpacity
              style={styles.scanButton}
              onPress={handleTrackPackage}
              disabled={trackingLoading}
            >
              {trackingLoading ? (
                <ActivityIndicator size="small" color="#666" />
              ) : (
                <Ionicons name="search" size={20} color="#666" />
              )}
            </TouchableOpacity>
          </View>
          {trackedPackage && (
            <View style={[styles.deliveryCard, { marginTop: 16 }]}>
              <View style={styles.deliveryHeader}>
                <Text style={styles.deliveryTitle}>{trackedPackage.packageName}</Text>
                <TouchableOpacity
                  style={styles.menuButton}
                  onPress={() => setTrackedPackage(null)}
                >
                  <Ionicons name="close" size={18} color="#666" />
                </TouchableOpacity>
              </View>
              <Text style={styles.deliveryStatus}>
                {formatStatus(trackedPackage.status)}
              </Text>
              <Text style={styles.deliveryRoute}>
                From {"\n"}
                <Text style={{ color: "#000", fontWeight: "600" }}>
                  {formatAddress(trackedPackage.originAddress) || "Origin"}
                </Text>
              </Text>
              <Text style={styles.deliverySubtext}>
                Shipped To{"\n"}
                <Text style={{ color: "#000", fontWeight: "600" }}>
                  {formatAddress(trackedPackage.destinationAddress) || "Destination"}
                </Text>
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color:
                    trackedPackage.status === "delivered"
                      ? "#4CAF50"
                      : trackedPackage.status === "in_transit"
                      ? "#2196F3"
                      : "#FF9800",
                  marginTop: 12,
                  fontWeight: "600",
                }}
              >
                Status: {formatStatus(trackedPackage.status)}
                {trackedPackage.currentLocation &&
                  ` - ${trackedPackage.currentLocation}`}
              </Text>
              {trackedPackage.estimatedDeliveryDate && (
                <Text style={{ fontSize: 11, color: "#666", marginTop: 4 }}>
                  Est. Delivery: {formatDate(trackedPackage.estimatedDeliveryDate)}
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Recent Delivery Section */}
        <View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={styles.sectionTitle}>Recent Delivery</Text>
            {userId && (
              <TouchableOpacity
                onPress={() => {
                  // Navigate to all deliveries screen (can be implemented later)
                  Alert.alert("Info", "View all deliveries feature coming soon");
                }}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingDeliveries ? (
            <View style={{ padding: 20, alignItems: "center" }}>
              <ActivityIndicator size="small" color="#373A5A" />
            </View>
          ) : recentDeliveries.length > 0 ? (
            recentDeliveries.map((delivery, index) => (
              <View key={delivery._id || index} style={styles.deliveryCard}>
                <View style={styles.deliveryHeader}>
                  <Text style={styles.deliveryTitle}>
                    {delivery.packageName || "Package"}
                  </Text>
                  <TouchableOpacity style={styles.menuButton}>
                    <Ionicons name="ellipsis-vertical" size={18} color="#666" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.deliveryStatus}>
                  {formatStatus(delivery.status)}
                </Text>
                <Text style={styles.deliveryRoute}>
                  From {"\n"}
                  <Text style={{ color: "#000", fontWeight: "600" }}>
                    {formatAddress(delivery.originAddress) || "Origin"}
                  </Text>
                </Text>
                <Text style={styles.deliverySubtext}>
                  Shipped To{"\n"}
                  <Text style={{ color: "#000", fontWeight: "600" }}>
                    {formatAddress(delivery.destinationAddress) || "Destination"}
                  </Text>
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color:
                      delivery.status === "delivered"
                        ? "#4CAF50"
                        : delivery.status === "in_transit"
                        ? "#2196F3"
                        : "#FF9800",
                    marginTop: 12,
                    fontWeight: "600",
                  }}
                >
                  Status: {formatStatus(delivery.status)}
                  {delivery.currentLocation && ` - ${delivery.currentLocation}`}
                </Text>
                {delivery.trackingNumber && (
                  <Text style={{ fontSize: 10, color: "#999", marginTop: 4 }}>
                    Tracking: {delivery.trackingNumber}
                  </Text>
                )}
              </View>
            ))
          ) : (
            <View style={styles.deliveryCard}>
              <Text style={{ color: "#999", textAlign: "center", padding: 20 }}>
                {userId
                  ? "No recent deliveries"
                  : "Login to see your recent deliveries"}
              </Text>
            </View>
          )}
        </View>

        {/* Our Service Section */}
        <Text style={styles.sectionTitle}>Our Service</Text>
        <View style={styles.serviceContainer}>
          <TouchableOpacity 
            style={styles.serviceCard}
            onPress={() => router.push("/(main)/SendPackageScreen")}
          >
            <View style={styles.serviceIcon}>
              <Ionicons name="bag-check" size={24} color="#373A5A" />
            </View>
            <Text style={styles.serviceText}>Courier</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.serviceCard}
            onPress={() => router.push("/(main)/TrackCourierScreen")}
          >
            <View style={styles.serviceIcon}>
              <Ionicons name="location-sharp" size={24} color="#373A5A" />
            </View>
            <Text style={styles.serviceText}>Tracking</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Packages Section */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text style={styles.sectionTitle}>Recent Packages</Text>
          {userId && (
            <TouchableOpacity
              onPress={() => {
                // Navigate to all packages screen (can be implemented later)
                Alert.alert("Info", "View all packages feature coming soon");
              }}
            >
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          )}
        </View>

        {loadingPackages ? (
          <View style={{ padding: 20, alignItems: "center" }}>
            <ActivityIndicator size="small" color="#373A5A" />
          </View>
        ) : recentPackages.length > 0 ? (
          recentPackages.map((pkg, index) => (
            <View key={pkg._id || index} style={styles.packageCard}>
              <View style={styles.packageInfo}>
                <Text style={styles.packageName}>
                  {pkg.packageName || "Package"}
                </Text>
                <Text style={styles.packageStatus}>
                  {formatStatus(pkg.status)}
                  {pkg.trackingNumber && ` - ${pkg.trackingNumber}`}
                </Text>
              </View>
              <Text style={styles.packagePrice}>
                {pkg.value ? `$${pkg.value}` : "-"}
              </Text>
            </View>
          ))
        ) : (
          <View style={styles.packageCard}>
            <Text style={{ color: "#999", textAlign: "center", padding: 10 }}>
              {userId
                ? "No recent packages"
                : "Login to see your recent packages"}
            </Text>
          </View>
        )}

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navIcon}
          onPress={() => router.push("/(main)/HomeScreen")}
        >
          <Ionicons name="home" size={24} color="#373A5A" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navIcon}>
          <Ionicons name="bag" size={24} color="#999" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.addButton}>
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navIcon}>
          <Ionicons name="notifications" size={24} color="#999" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.navIcon}>
          <Ionicons name="person" size={24} color="#999" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
