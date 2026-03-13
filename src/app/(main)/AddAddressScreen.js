import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { useLanguage } from "../../contexts/LanguageContext";

const BASE_URL = "http://192.168.100.8:5000/api";

export default function AddAddressScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [address, setAddress] = useState({
    label: "",
    name: "",
    phone: "",
    street: "",
    city: "",
    country: "",
  });
  const [selectedLabel, setSelectedLabel] = useState("Home");

  const handleSaveAddress = async () => {
    // Validate required fields
    if (!address.name || !address.phone || !address.street || !address.city || !address.country) {
      Alert.alert(t("error"), t("allFieldsRequired"));
      return;
    }

    setSaving(true);
    try {
      // Get userId from AsyncStorage
      const userDataString = await AsyncStorage.getItem('userData');
      if (!userDataString) {
        Alert.alert("Error", "User not found. Please login again.");
        setSaving(false);
        return;
      }

      const userData = JSON.parse(userDataString);
      const userId = userData.userId;

      if (!userId) {
        Alert.alert("Error", "User ID not found. Please login again.");
        setSaving(false);
        return;
      }

      // Prepare address data
      const addressData = {
        label: selectedLabel,
        name: address.name,
        phone: address.phone,
        street: address.street,
        city: address.city,
        country: address.country,
        isDefault: false, // Can be set later
      };

      // Save address to backend
      const response = await axios.post(
        `${BASE_URL}/addresses/${userId}`,
        addressData
      );

      Alert.alert(t("success"), t("addressSaved"), [
        {
          text: t("ok"),
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error saving address:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to save address. Please try again.";
      Alert.alert("Error", errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add New Address</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>{t("addressLabel")}</Text>
          <View style={styles.labelOptions}>
            {["Home", "Office", "Other"].map((label) => (
              <TouchableOpacity
                key={label}
                style={[
                  styles.labelButton,
                  selectedLabel === label && styles.labelButtonActive,
                ]}
                onPress={() => setSelectedLabel(label)}
              >
                <Ionicons
                  name={
                    label === "Home"
                      ? "home"
                      : label === "Office"
                      ? "business"
                      : "location"
                  }
                  size={20}
                  color={selectedLabel === label ? "#fff" : "#373A5A"}
                />
                <Text
                  style={[
                    styles.labelButtonText,
                    selectedLabel === label && styles.labelButtonTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Contact Information</Text>
          <TextInput
            style={styles.input}
            placeholder={t("fullName")}
            value={address.name}
            onChangeText={(text) => setAddress({ ...address, name: text })}
            placeholderTextColor="#999"
          />

          <TextInput
            style={styles.input}
            placeholder="Phone Number"
            value={address.phone}
            onChangeText={(text) => setAddress({ ...address, phone: text })}
            keyboardType="phone-pad"
            placeholderTextColor="#999"
          />

          <Text style={styles.sectionTitle}>{t("addressDetails")}</Text>
          <TextInput
            style={styles.input}
            placeholder="Street Address"
            value={address.street}
            onChangeText={(text) => setAddress({ ...address, street: text })}
            placeholderTextColor="#999"
          />

          <TextInput
            style={styles.input}
            placeholder={t("city")}
            value={address.city}
            onChangeText={(text) => setAddress({ ...address, city: text })}
            placeholderTextColor="#999"
          />

          <TextInput
            style={styles.input}
            placeholder="Country"
            value={address.country}
            onChangeText={(text) => setAddress({ ...address, country: text })}
            placeholderTextColor="#999"
          />

          <TouchableOpacity style={styles.locationButton}>
            <Ionicons name="locate" size={20} color="#373A5A" />
            <Text style={styles.locationButtonText}>{t("useCurrentLocation")}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSaveAddress}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>Save Address</Text>
          )}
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
    marginTop: 8,
  },
  labelOptions: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  labelButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingVertical: 12,
  },
  labelButtonActive: {
    backgroundColor: "#373A5A",
    borderColor: "#373A5A",
  },
  labelButtonText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
    marginLeft: 8,
  },
  labelButtonTextActive: {
    color: "#fff",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: "#000",
    marginBottom: 12,
  },
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  locationButtonText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
    marginLeft: 8,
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
  saveButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
});
