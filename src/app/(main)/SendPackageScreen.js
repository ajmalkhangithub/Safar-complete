import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function SendPackageScreen() {
  const router = useRouter();
  const [shipmentType, setShipmentType] = useState("");
  const [senderDetails, setSenderDetails] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [packageSize, setPackageSize] = useState("");
  const [deliveryType, setDeliveryType] = useState("");

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Send Package</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Shipment Type */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Shipment Type</Text>
          <TouchableOpacity style={styles.dropdown}>
            <Text style={shipmentType ? styles.dropdownText : styles.placeholder}>
              {shipmentType || "Select Shipment Type"}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#999" />
          </TouchableOpacity>
        </View>

        {/* Sender Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sender Details</Text>
          <TextInput
            style={styles.input}
            placeholder="Full Name"
            value={senderDetails.name}
            onChangeText={(text) =>
              setSenderDetails({ ...senderDetails, name: text })
            }
            placeholderTextColor="#999"
          />
          <TextInput
            style={styles.input}
            placeholder="Phone Number"
            value={senderDetails.phone}
            onChangeText={(text) =>
              setSenderDetails({ ...senderDetails, phone: text })
            }
            keyboardType="phone-pad"
            placeholderTextColor="#999"
          />
          <TextInput
            style={styles.input}
            placeholder="Address"
            value={senderDetails.address}
            onChangeText={(text) =>
              setSenderDetails({ ...senderDetails, address: text })
            }
            placeholderTextColor="#999"
          />
          <TouchableOpacity style={styles.linkButton}>
            <Ionicons name="document-outline" size={20} color="#373A5A" />
            <Text style={styles.linkText}>Confirm Pickup Address</Text>
          </TouchableOpacity>
        </View>

        {/* Package Size */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Package Size</Text>
          <View style={styles.sizeContainer}>
            <TouchableOpacity
              style={[
                styles.sizeBox,
                packageSize === "small" && styles.sizeBoxActive,
              ]}
              onPress={() => setPackageSize("small")}
            >
              <Ionicons name="cube-outline" size={32} color="#373A5A" />
              <Text style={styles.sizeText}>{'< 5KG'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.sizeBox,
                packageSize === "medium" && styles.sizeBoxActive,
              ]}
              onPress={() => setPackageSize("medium")}
            >
              <Ionicons name="cube-outline" size={32} color="#373A5A" />
              <Text style={styles.sizeText}>5KG - 10KG</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.sizeBox,
                packageSize === "large" && styles.sizeBoxActive,
              ]}
              onPress={() => setPackageSize("large")}
            >
              <Ionicons name="cube-outline" size={32} color="#373A5A" />
              <Text style={styles.sizeText}>{'> 10KG'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Delivery Type */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Type</Text>
          <TouchableOpacity style={styles.dropdown}>
            <Text style={deliveryType ? styles.dropdownText : styles.placeholder}>
              {deliveryType || "Select Delivery Type"}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#999" />
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Next Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.nextButton}
          onPress={() => router.push("/(main)/ReceiverDetailsScreen")}
        >
          <Text style={styles.nextButtonText}>Next</Text>
        </TouchableOpacity>
      </View>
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
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 50,
  },
  dropdownText: {
    fontSize: 14,
    color: "#000",
  },
  placeholder: {
    fontSize: 14,
    color: "#999",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 50,
    fontSize: 14,
    color: "#000",
    marginBottom: 12,
  },
  linkButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  linkText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
    marginLeft: 8,
  },
  sizeContainer: {
    flexDirection: "row",
    gap: 12,
  },
  sizeBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  sizeBoxActive: {
    borderColor: "#373A5A",
    backgroundColor: "#f0f0f5",
  },
  sizeText: {
    fontSize: 12,
    color: "#666",
    marginTop: 8,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  nextButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
  },
  nextButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});
