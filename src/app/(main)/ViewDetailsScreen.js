import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/packages";

export default function ViewDetailsScreen() {
  const router = useRouter();
  const { packageId } = useLocalSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [packageData, setPackageData] = useState(null);

  useEffect(() => {
    if (packageId) {
      fetchPackageDetails();
    }
  }, [packageId]);

  const fetchPackageDetails = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/${packageId}`);
      setPackageData(response.data.data);
    } catch (error) {
      console.error("Fetch package details error:", error);
      Alert.alert("Error", "Failed to load package details");
    } finally {
      setLoading(false);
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

  const formatAddress = (address) => {
    if (!address) return "N/A";
    if (typeof address === "string") return address;
    const parts = [];
    if (address.street) parts.push(address.street);
    if (address.city) parts.push(address.city);
    if (address.state) parts.push(address.state);
    if (address.country) parts.push(address.country);
    return parts.join(", ") || "N/A";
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

  const getStatusMessage = (status) => {
    const messages = {
      pending: "Your package request is pending",
      confirmed: "Your package has been confirmed",
      in_transit: "Your package is in transit",
      out_for_delivery: "Your package is out for delivery",
      delivered: "Your package has been delivered successfully",
      cancelled: "Your package request was cancelled",
    };
    return messages[status] || "Package status update";
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
        </View>
      </View>
    );
  }

  if (!packageData) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="cube-outline" size={64} color="#ccc" />
          <Text style={styles.emptyText}>Package not found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={[styles.statusCard, { backgroundColor: `${getStatusColor(packageData.status)}15` }]}>
          <View style={styles.statusHeader}>
            <Ionicons 
              name={packageData.status === "delivered" ? "checkmark-circle" : packageData.status === "cancelled" ? "close-circle" : "time"} 
              size={48} 
              color={getStatusColor(packageData.status)} 
            />
            <Text style={[styles.statusTitle, { color: getStatusColor(packageData.status) }]}>
              {packageData.status.charAt(0).toUpperCase() + packageData.status.slice(1).replace(/_/g, " ")}
            </Text>
            <Text style={styles.statusSubtitle}>
              {getStatusMessage(packageData.status)}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Information</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Package ID</Text>
              <Text style={styles.infoValue} numberOfLines={1}>{packageData._id || packageData.id}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Date</Text>
              <Text style={styles.infoValue}>{formatDate(packageData.createdAt)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Tracking Number</Text>
              <Text style={styles.infoValue}>{packageData.trackingNumber || "N/A"}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Package</Text>
              <Text style={styles.infoValue}>{packageData.packageName}</Text>
            </View>
            {packageData.description && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Description</Text>
                <Text style={styles.infoValue}>{packageData.description}</Text>
              </View>
            )}
            {packageData.packageType && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Type</Text>
                <Text style={styles.infoValue}>{packageData.packageType}</Text>
              </View>
            )}
            {packageData.weight && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Weight</Text>
                <Text style={styles.infoValue}>{packageData.weight} kg</Text>
              </View>
            )}
            {packageData.estimatedDeliveryDate && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Est. Delivery</Text>
                <Text style={styles.infoValue}>{formatDate(packageData.estimatedDeliveryDate)}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sender Details</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={20} color="#666" />
              <Text style={styles.detailText}>{packageData.sender?.name || "N/A"}</Text>
            </View>
            {packageData.sender?.phone && (
              <View style={styles.infoRow}>
                <Ionicons name="call-outline" size={20} color="#666" />
                <Text style={styles.detailText}>{packageData.sender.phone}</Text>
              </View>
            )}
            {packageData.sender?.email && (
              <View style={styles.infoRow}>
                <Ionicons name="mail-outline" size={20} color="#666" />
                <Text style={styles.detailText}>{packageData.sender.email}</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={20} color="#666" />
              <Text style={styles.detailText}>
                {formatAddress(packageData.sender?.address || packageData.originAddress)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Receiver Details</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={20} color="#666" />
              <Text style={styles.detailText}>{packageData.receiver?.name || "N/A"}</Text>
            </View>
            {packageData.receiver?.phone && (
              <View style={styles.infoRow}>
                <Ionicons name="call-outline" size={20} color="#666" />
                <Text style={styles.detailText}>{packageData.receiver.phone}</Text>
              </View>
            )}
            {packageData.receiver?.email && (
              <View style={styles.infoRow}>
                <Ionicons name="mail-outline" size={20} color="#666" />
                <Text style={styles.detailText}>{packageData.receiver.email}</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={20} color="#666" />
              <Text style={styles.detailText}>
                {formatAddress(packageData.receiver?.address || packageData.destinationAddress)}
              </Text>
            </View>
          </View>
        </View>

        {packageData.compensation && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Summary</Text>
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Compensation</Text>
                <Text style={styles.infoValue}>PKR {packageData.compensation.toFixed(2)}</Text>
              </View>
              {packageData.insurance && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Insurance</Text>
                  <Text style={styles.infoValue}>Included</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {packageData.status === "delivered" && (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.reviewButton}
              onPress={() => router.push("/(main)/WriteReviewScreen")}
            >
              <Text style={styles.reviewButtonText}>Write a Review</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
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
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
  },
  statusCard: {
    backgroundColor: "#f0f9f4",
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
    padding: 24,
  },
  statusHeader: {
    alignItems: "center",
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#4CAF50",
    marginTop: 12,
  },
  statusSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
    textAlign: "center",
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: "#666",
    flex: 1,
  },
  infoValue: {
    fontSize: 14,
    color: "#000",
    fontWeight: "600",
    flex: 1,
    textAlign: "right",
  },
  detailText: {
    fontSize: 14,
    color: "#000",
    marginLeft: 12,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: "#ddd",
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  totalValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#373A5A",
  },
  reviewButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
  },
  reviewButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});
