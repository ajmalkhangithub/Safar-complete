import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function TrackCourierScreen() {
  const router = useRouter();

  const trackingDetails = {
    trackingNumber: "TRK123456789",
    status: "In Transit",
    currentLocation: "Karachi Distribution Center",
    estimatedDelivery: "Tomorrow, 3:00 PM",
  };

  const trackingSteps = [
    { label: "Order Placed", time: "Dec 15, 10:00 AM", completed: true },
    { label: "Picked Up", time: "Dec 15, 2:00 PM", completed: true },
    { label: "In Transit", time: "Dec 16, 9:00 AM", completed: true },
    { label: "Out for Delivery", time: "Pending", completed: false },
    { label: "Delivered", time: "Pending", completed: false },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Track Courier</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.mapContainer}>
          <Ionicons name="location" size={40} color="#373A5A" />
          <Text style={styles.mapText}>Live Tracking Map</Text>
          <Text style={styles.locationText}>{trackingDetails.currentLocation}</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Tracking Number</Text>
            <Text style={styles.infoValue}>{trackingDetails.trackingNumber}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{trackingDetails.status}</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Estimated Delivery</Text>
            <Text style={styles.infoValue}>{trackingDetails.estimatedDelivery}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tracking History</Text>
          {trackingSteps.map((step, index) => (
            <View key={index} style={styles.stepContainer}>
              <View style={styles.stepLeft}>
                <View
                  style={[
                    styles.stepDot,
                    step.completed && styles.stepDotCompleted,
                  ]}
                >
                  {step.completed && (
                    <Ionicons name="checkmark" size={12} color="#fff" />
                  )}
                </View>
                {index < trackingSteps.length - 1 && (
                  <View
                    style={[
                      styles.stepLine,
                      step.completed && styles.stepLineCompleted,
                    ]}
                  />
                )}
              </View>
              <View style={styles.stepRight}>
                <Text
                  style={[
                    styles.stepLabel,
                    step.completed && styles.stepLabelCompleted,
                  ]}
                >
                  {step.label}
                </Text>
                <Text style={styles.stepTime}>{step.time}</Text>
              </View>
            </View>
          ))}
        </View>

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
  mapContainer: {
    height: 200,
    backgroundColor: "#f0f0f5",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
  },
  mapText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#373A5A",
    marginTop: 12,
  },
  locationText: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  infoCard: {
    backgroundColor: "#f9f9f9",
    marginHorizontal: 20,
    marginTop: 20,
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
  },
  infoValue: {
    fontSize: 14,
    color: "#000",
    fontWeight: "600",
  },
  statusBadge: {
    backgroundColor: "#FFA500",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: "#fff",
    fontWeight: "600",
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  stepContainer: {
    flexDirection: "row",
    marginBottom: 20,
  },
  stepLeft: {
    alignItems: "center",
    marginRight: 16,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  stepDotCompleted: {
    borderColor: "#373A5A",
    backgroundColor: "#373A5A",
  },
  stepLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#ddd",
    marginTop: 4,
  },
  stepLineCompleted: {
    backgroundColor: "#373A5A",
  },
  stepRight: {
    flex: 1,
  },
  stepLabel: {
    fontSize: 14,
    color: "#666",
    fontWeight: "600",
  },
  stepLabelCompleted: {
    color: "#000",
  },
  stepTime: {
    fontSize: 12,
    color: "#999",
    marginTop: 2,
  },
});
