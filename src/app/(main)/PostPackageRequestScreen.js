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
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Checkbox } from "expo-checkbox";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/packages";

const PACKAGE_TYPES = [
  "document",
  "parcel",
  "fragile",
  "electronics",
  "clothing",
  "food",
  "other",
];

export default function PostPackageRequestScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();

  // Debug: Log to see if screen is loading
  useEffect(() => {
    console.log("PostPackageRequestScreen loaded, userId:", userId);
    if (!userId) {
      Alert.alert(
        "Warning",
        "User ID not found. Please make sure you're logged in.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    }
  }, [userId]);

  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showPackageTypePicker, setShowPackageTypePicker] = useState(false);
  const [showPickupLocationPicker, setShowPickupLocationPicker] = useState(false);
  const [showDestinationPicker, setShowDestinationPicker] = useState(false);

  // Calendar state
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  // Update calendar month when picker opens
  useEffect(() => {
    if (showDatePicker) {
      const currentDate = formData.deliveryTimeframe 
        ? new Date(formData.deliveryTimeframe) 
        : new Date();
      setCalendarMonth(currentDate);
    }
  }, [showDatePicker]);

  const [formData, setFormData] = useState({
    pickupLocation: {
      address: "",
      latitude: null,
      longitude: null,
    },
    destinationLocation: {
      address: "",
      latitude: null,
      longitude: null,
    },
    packageSize: "",
    weight: "",
    packageType: "",
    deliveryTimeframe: null, // Changed to Date object or null
    compensation: "",
    insurance: false,
    photos: [],
  });

  // Request location permission
  const requestLocationPermission = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Please grant location permissions to use this feature."
      );
      return false;
    }
    return true;
  };

  // Get current location
  const getCurrentLocation = async (type) => {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) return;

    try {
      setLoading(true);
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Reverse geocode to get address
      const geocode = await Location.reverseGeocodeAsync({ latitude, longitude });
      const address = geocode[0]
        ? `${geocode[0].street || ""} ${geocode[0].city || ""} ${geocode[0].region || ""} ${geocode[0].country || ""}`
        : `${latitude}, ${longitude}`;

      if (type === "pickup") {
        setFormData({
          ...formData,
          pickupLocation: { address, latitude, longitude },
        });
      } else {
        setFormData({
          ...formData,
          destinationLocation: { address, latitude, longitude },
        });
      }
    } catch (error) {
      Alert.alert("Error", "Failed to get location");
    } finally {
      setLoading(false);
    }
  };

  // Handle location search (simplified - can be enhanced with Google Places API)
  const handleLocationSearch = (type, searchText) => {
    // For now, just update the address text
    // In production, integrate with Google Places API or similar
    if (type === "pickup") {
      setFormData({
        ...formData,
        pickupLocation: { ...formData.pickupLocation, address: searchText },
      });
    } else {
      setFormData({
        ...formData,
        destinationLocation: { ...formData.destinationLocation, address: searchText },
      });
    }
  };

  // Upload package photos
  const handleUploadPhotos = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Please grant camera roll permissions.");
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets) {
        const newPhotos = result.assets.map((asset) => asset.uri);
        setFormData({
          ...formData,
          photos: [...formData.photos, ...newPhotos],
        });
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick images");
    }
  };

  // Remove photo
  const removePhoto = (index) => {
    const newPhotos = formData.photos.filter((_, i) => i !== index);
    setFormData({ ...formData, photos: newPhotos });
  };

  // Calendar helper functions
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getCalendarDays = (date) => {
    const daysInMonth = getDaysInMonth(date);
    const firstDay = getFirstDayOfMonth(date);
    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    // Add all days of the month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }

    return days;
  };

  const isSameDay = (date1, date2) => {
    if (!date1 || !date2) return false;
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  };

  const isToday = (day, monthDate) => {
    const today = new Date();
    const checkDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), day);
    return isSameDay(today, checkDate);
  };

  const formatDate = (date) => {
    if (!date) return "";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatMonthYear = (date) => {
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const navigateMonth = (direction) => {
    const newMonth = new Date(calendarMonth);
    newMonth.setMonth(newMonth.getMonth() + direction);
    setCalendarMonth(newMonth);
  };

  // Handle date selection
  const handleDateSelect = (day, monthDate) => {
    const selectedDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), day);
    setFormData({ ...formData, deliveryTimeframe: selectedDate });
    setShowDatePicker(false);
  };

  // Validate form
  const validateForm = () => {
    if (!formData.pickupLocation.address) {
      Alert.alert("Error", "Please select pickup location");
      return false;
    }
    if (!formData.destinationLocation.address) {
      Alert.alert("Error", "Please select destination location");
      return false;
    }
    if (!formData.packageSize) {
      Alert.alert("Error", "Please enter package size");
      return false;
    }
    if (!formData.weight) {
      Alert.alert("Error", "Please enter package weight");
      return false;
    }
    if (!formData.packageType) {
      Alert.alert("Error", "Please select package type");
      return false;
    }
    if (!formData.deliveryTimeframe) {
      Alert.alert("Error", "Please select delivery timeframe");
      return false;
    }
    if (!formData.compensation) {
      Alert.alert("Error", "Please enter compensation offer");
      return false;
    }
    if (!userId) {
      Alert.alert("Error", "User ID is required");
      return false;
    }
    return true;
  };

  // Handle preview
  const handlePreview = () => {
    if (!validateForm()) return;

    // Navigate to preview screen or show preview modal
    Alert.alert(
      "Preview",
      `Package Type: ${formData.packageType}\nWeight: ${formData.weight}kg\nCompensation: $${formData.compensation}\nDelivery Date: ${formData.deliveryTimeframe ? formatDate(formData.deliveryTimeframe) : 'Not selected'}`,
      [
        { text: "Edit", style: "cancel" },
        { text: "Post Request", onPress: handlePostRequest },
      ]
    );
  };

  // Handle post request
  const handlePostRequest = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Prepare package data
      const packageData = {
        userId,
        packageName: `${formData.packageType} Package`,
        description: `Package from ${formData.pickupLocation.address} to ${formData.destinationLocation.address}`,
        weight: parseFloat(formData.weight),
        packageType: formData.packageType,
        compensation: parseFloat(formData.compensation),
        insurance: formData.insurance,
        estimatedDeliveryDate: formData.deliveryTimeframe instanceof Date 
          ? formData.deliveryTimeframe 
          : new Date(formData.deliveryTimeframe),
        originAddress: {
          street: formData.pickupLocation.address,
          city: "",
          state: "",
          country: "",
        },
        destinationAddress: {
          street: formData.destinationLocation.address,
          city: "",
          state: "",
          country: "",
        },
        sender: {
          name: "",
          email: "",
          phone: "",
          address: formData.pickupLocation.address,
        },
        receiver: {
          name: "",
          email: "",
          phone: "",
          address: formData.destinationLocation.address,
        },
      };

      // Create FormData for file uploads
      const formDataToSend = new FormData();
      Object.keys(packageData).forEach((key) => {
        if (key === "estimatedDeliveryDate") {
          formDataToSend.append(key, packageData[key].toISOString());
        } else if (typeof packageData[key] === "object") {
          formDataToSend.append(key, JSON.stringify(packageData[key]));
        } else {
          formDataToSend.append(key, packageData[key]);
        }
      });

      // Add photos
      formData.photos.forEach((photo, index) => {
        formDataToSend.append("photos", {
          uri: photo,
          type: "image/jpeg",
          name: `photo_${index}.jpg`,
        });
      });

      const response = await axios.post(`${BASE_URL}/create`, formDataToSend, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      Alert.alert("Success", "Package request posted successfully!", [
        {
          text: "OK",
          onPress: () => {
            router.replace({
              pathname: "/(main)/SenderDashboardScreen",
              params: { userId },
            });
          },
        },
      ]);
    } catch (error) {
      console.error("Post package error:", error);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to post package request"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Post Package Request</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Pickup Location */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pickup Location *</Text>
          <View style={styles.locationContainer}>
            <TextInput
              style={styles.locationInput}
              placeholder="Search or enter pickup address"
              value={formData.pickupLocation.address}
              onChangeText={(text) => handleLocationSearch("pickup", text)}
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => getCurrentLocation("pickup")}
            >
              <Ionicons name="locate" size={20} color="#373A5A" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.mapButton}
            onPress={() => setShowPickupLocationPicker(true)}
          >
            <Ionicons name="map" size={20} color="#373A5A" />
            <Text style={styles.mapButtonText}>Select on Map</Text>
          </TouchableOpacity>
        </View>

        {/* Destination Location */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Destination Location *</Text>
          <View style={styles.locationContainer}>
            <TextInput
              style={styles.locationInput}
              placeholder="Search or enter destination address"
              value={formData.destinationLocation.address}
              onChangeText={(text) => handleLocationSearch("destination", text)}
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => getCurrentLocation("destination")}
            >
              <Ionicons name="locate" size={20} color="#373A5A" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.mapButton}
            onPress={() => setShowDestinationPicker(true)}
          >
            <Ionicons name="map" size={20} color="#373A5A" />
            <Text style={styles.mapButtonText}>Select on Map</Text>
          </TouchableOpacity>
        </View>

        {/* Package Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Package Details *</Text>

          {/* Size */}
          <Text style={styles.label}>Size (e.g., 10x10x5 cm)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter package dimensions"
            value={formData.packageSize}
            onChangeText={(text) =>
              setFormData({ ...formData, packageSize: text })
            }
            placeholderTextColor="#999"
          />

          {/* Weight */}
          <Text style={styles.label}>Weight (kg) *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter weight in kg"
            value={formData.weight}
            onChangeText={(text) =>
              setFormData({ ...formData, weight: text })
            }
            keyboardType="decimal-pad"
            placeholderTextColor="#999"
          />

          {/* Type Dropdown */}
          <Text style={styles.label}>Package Type *</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => setShowPackageTypePicker(true)}
          >
            <Text
              style={
                formData.packageType
                  ? styles.dropdownText
                  : styles.placeholder
              }
            >
              {formData.packageType
                ? formData.packageType.charAt(0).toUpperCase() +
                  formData.packageType.slice(1)
                : "Select Package Type"}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#999" />
          </TouchableOpacity>
        </View>

        {/* Delivery Timeframe */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Timeframe *</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar" size={20} color="#373A5A" />
            <Text
              style={
                formData.deliveryTimeframe
                  ? styles.dateButtonText
                  : styles.placeholder
              }
            >
              {formData.deliveryTimeframe ? formatDate(formData.deliveryTimeframe) : "Select delivery date"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Upload Package Photos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upload Package Photos</Text>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleUploadPhotos}
          >
            <Ionicons name="camera" size={24} color="#373A5A" />
            <Text style={styles.uploadButtonText}>Upload Photos</Text>
          </TouchableOpacity>

          {/* Display uploaded photos */}
          {formData.photos.length > 0 && (
            <View style={styles.photosContainer}>
              {formData.photos.map((photo, index) => (
                <View key={index} style={styles.photoItem}>
                  <Image source={{ uri: photo }} style={styles.photo} />
                  <TouchableOpacity
                    style={styles.removePhotoButton}
                    onPress={() => removePhoto(index)}
                  >
                    <Ionicons name="close-circle" size={24} color="#F44336" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Compensation Offer */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Compensation Offer *</Text>
          <View style={styles.currencyContainer}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={styles.currencyInput}
              placeholder="0.00"
              value={formData.compensation}
              onChangeText={(text) =>
                setFormData({ ...formData, compensation: text })
              }
              keyboardType="decimal-pad"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        {/* Optional Insurance */}
        <View style={styles.section}>
          <View style={styles.checkboxContainer}>
            <Checkbox
              value={formData.insurance}
              onValueChange={(value) =>
                setFormData({ ...formData, insurance: value })
              }
              color={formData.insurance ? "#373A5A" : undefined}
            />
            <Text style={styles.checkboxLabel}>
              Optional Insurance (Recommended)
            </Text>
          </View>
        </View>

        <View style={{ height: 140 }} />
      </ScrollView>

      {/* Footer Buttons */}
      <SafeAreaView style={styles.footerContainer} edges={["bottom"]}>
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.button, styles.previewButton]}
            onPress={handlePreview}
            disabled={loading}
          >
            <Text style={styles.previewButtonText}>Preview</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.postButton]}
            onPress={handlePostRequest}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.postButtonText}>Post Request</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Modern Calendar Date Picker */}
      {showDatePicker && (
        <Modal
          visible={showDatePicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Delivery Date</Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              
              {/* Calendar Navigation */}
              <View style={styles.calendarHeader}>
                <TouchableOpacity
                  style={styles.calendarNavButton}
                  onPress={() => navigateMonth(-1)}
                >
                  <Ionicons name="chevron-back" size={24} color="#373A5A" />
                </TouchableOpacity>
                <Text style={styles.calendarMonthYear}>
                  {formatMonthYear(calendarMonth)}
                </Text>
                <TouchableOpacity
                  style={styles.calendarNavButton}
                  onPress={() => navigateMonth(1)}
                >
                  <Ionicons name="chevron-forward" size={24} color="#373A5A" />
                </TouchableOpacity>
              </View>

              {/* Calendar Days */}
              <View style={styles.calendarContainer}>
                {/* Day Headers */}
                <View style={styles.calendarWeekRow}>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <View key={day} style={styles.calendarDayHeader}>
                      <Text style={styles.calendarDayHeaderText}>{day}</Text>
                    </View>
                  ))}
                </View>

                {/* Calendar Days Grid */}
                <View style={styles.calendarDaysGrid}>
                  {getCalendarDays(calendarMonth).map((day, index) => {
                    if (day === null) {
                      return <View key={index} style={styles.calendarDay} />;
                    }
                    
                    const dayDate = new Date(
                      calendarMonth.getFullYear(),
                      calendarMonth.getMonth(),
                      day
                    );
                    const isSelected = formData.deliveryTimeframe && isSameDay(dayDate, formData.deliveryTimeframe);
                    const isTodayDate = isToday(day, calendarMonth);

                    return (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.calendarDay,
                          isTodayDate && styles.calendarDayToday,
                          isSelected && styles.calendarDaySelected,
                        ]}
                        onPress={() => handleDateSelect(day, calendarMonth)}
                      >
                        <Text
                          style={[
                            styles.calendarDayText,
                            isTodayDate && styles.calendarDayTextToday,
                            isSelected && styles.calendarDayTextSelected,
                          ]}
                        >
                          {day}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Package Type Picker Modal */}
      <Modal
        visible={showPackageTypePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPackageTypePicker(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Package Type</Text>
            <ScrollView>
              {PACKAGE_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={styles.pickerItem}
                  onPress={() => {
                    setFormData({
                      ...formData,
                      packageType: type,
                    });
                    setShowPackageTypePicker(false);
                  }}
                >
                  <Text style={styles.pickerItemText}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                  {formData.packageType === type && (
                    <Ionicons name="checkmark" size={20} color="#373A5A" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowPackageTypePicker(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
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
    paddingVertical: 16,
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
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 8,
    marginTop: 8,
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  locationInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 50,
    fontSize: 14,
    color: "#000",
  },
  locationButton: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: "#f5f5f5",
    alignItems: "center",
    justifyContent: "center",
  },
  mapButton: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingVertical: 12,
    gap: 8,
  },
  mapButtonText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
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
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 50,
    marginBottom: 12,
  },
  dropdownText: {
    fontSize: 14,
    color: "#000",
  },
  placeholder: {
    fontSize: 14,
    color: "#999",
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 50,
    gap: 8,
  },
  dateButtonText: {
    fontSize: 14,
    color: "#000",
  },
  uploadButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#ddd",
    borderStyle: "dashed",
    borderRadius: 8,
    paddingVertical: 20,
    gap: 8,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  photosContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 12,
  },
  photoItem: {
    position: "relative",
    width: 100,
    height: 100,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removePhotoButton: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "#fff",
    borderRadius: 12,
  },
  currencyContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 50,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    marginRight: 8,
  },
  currencyInput: {
    flex: 1,
    fontSize: 16,
    color: "#000",
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkboxLabel: {
    fontSize: 14,
    color: "#000",
  },
  footerContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  footer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  button: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  previewButton: {
    backgroundColor: "#f5f5f5",
  },
  previewButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#373A5A",
  },
  postButton: {
    backgroundColor: "#373A5A",
  },
  postButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "80%",
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 20,
  },
  datePickerContainer: {
    marginBottom: 20,
  },
  pickerItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  pickerItemText: {
    fontSize: 16,
    color: "#000",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#f5f5f5",
    alignItems: "center",
  },
  modalButtonPrimary: {
    backgroundColor: "#373A5A",
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  modalButtonTextPrimary: {
    color: "#fff",
  },
  // Calendar Styles
  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  calendarNavButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#f5f5f5",
  },
  calendarMonthYear: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  calendarContainer: {
    padding: 20,
  },
  calendarWeekRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  calendarDayHeader: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
  },
  calendarDayHeaderText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
    textTransform: "uppercase",
  },
  calendarDaysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarDay: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    margin: 2,
  },
  calendarDayToday: {
    backgroundColor: "#E3F2FD",
    borderWidth: 1,
    borderColor: "#2196F3",
  },
  calendarDaySelected: {
    backgroundColor: "#373A5A",
  },
  calendarDayText: {
    fontSize: 14,
    color: "#000",
    fontWeight: "500",
  },
  calendarDayTextToday: {
    color: "#2196F3",
    fontWeight: "700",
  },
  calendarDayTextSelected: {
    color: "#fff",
    fontWeight: "700",
  },
});
