import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
// Using React Native's built-in date/time handling
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const TRIPS_URL = `${BASE_URL}/trips`;

const TRANSPORT_MODES = [
  { value: "plane", label: "Plane" },
  { value: "train", label: "Train" },
  { value: "car", label: "Car" },
  { value: "bus", label: "Bus" },
  { value: "ship", label: "Ship" },
  { value: "other", label: "Other" },
];

const ITEM_TYPES = [
  "document",
  "parcel",
  "fragile",
  "electronics",
  "clothing",
  "food",
  "other",
];

export default function PostTripScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showDepartureDatePicker, setShowDepartureDatePicker] = useState(false);
  const [showArrivalDatePicker, setShowArrivalDatePicker] = useState(false);
  const [showDepartureTimePicker, setShowDepartureTimePicker] = useState(false);
  const [showArrivalTimePicker, setShowArrivalTimePicker] = useState(false);
  
  // Calendar state
  const [departureCalendarMonth, setDepartureCalendarMonth] = useState(new Date());
  const [arrivalCalendarMonth, setArrivalCalendarMonth] = useState(new Date());
  
  // Update calendar months when pickers open
  useEffect(() => {
    if (showDepartureDatePicker) {
      setDepartureCalendarMonth(new Date(formData.departureDate));
    }
  }, [showDepartureDatePicker]);
  
  useEffect(() => {
    if (showArrivalDatePicker) {
      setArrivalCalendarMonth(new Date(formData.arrivalDate));
    }
  }, [showArrivalDatePicker]);
  const [showTransportModePicker, setShowTransportModePicker] = useState(false);
  const [showItemTypesPicker, setShowItemTypesPicker] = useState(false);

  const [formData, setFormData] = useState({
    tripName: "",
    description: "",
    originAddress: {
      street: "",
      city: "",
      state: "",
      country: "",
      zipCode: "",
    },
    destinationAddress: {
      street: "",
      city: "",
      state: "",
      country: "",
      zipCode: "",
    },
    departureDate: new Date(),
    departureTime: new Date(),
    arrivalDate: new Date(),
    arrivalTime: new Date(),
    availableSpace: "",
    maxWeight: "",
    transportMode: "",
    acceptedItemTypes: [],
    suggestedReward: "",
  });

  const [originSearchText, setOriginSearchText] = useState("");
  const [destinationSearchText, setDestinationSearchText] = useState("");

  useEffect(() => {
    if (!userId) {
      Alert.alert("Error", "User ID is required");
      router.back();
    }
  }, [userId]);

  const handleGetCurrentLocation = async (type) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission needed", "Please grant location permissions");
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const [address] = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      const addressObj = {
        street: address.street || "",
        city: address.city || "",
        state: address.region || "",
        country: address.country || "",
        zipCode: address.postalCode || "",
      };

      if (type === "origin") {
        setFormData({ ...formData, originAddress: addressObj });
        setOriginSearchText(
          `${address.street || ""}, ${address.city || ""}, ${address.region || ""}`
        );
      } else {
        setFormData({ ...formData, destinationAddress: addressObj });
        setDestinationSearchText(
          `${address.street || ""}, ${address.city || ""}, ${address.region || ""}`
        );
      }
    } catch (error) {
      console.error("Get location error:", error);
      Alert.alert("Error", "Failed to get current location");
    }
  };

  // Date/Time change handlers are now handled directly in the modal TextInputs

  const combineDateTime = (date, time) => {
    const combined = new Date(date);
    combined.setHours(time.getHours());
    combined.setMinutes(time.getMinutes());
    return combined;
  };

  const handleToggleItemType = (itemType) => {
    const currentTypes = formData.acceptedItemTypes;
    if (currentTypes.includes(itemType)) {
      setFormData({
        ...formData,
        acceptedItemTypes: currentTypes.filter((t) => t !== itemType),
      });
    } else {
      setFormData({
        ...formData,
        acceptedItemTypes: [...currentTypes, itemType],
      });
    }
  };

  const validateForm = () => {
    if (!formData.tripName.trim()) {
      Alert.alert("Error", "Please enter a trip name");
      return false;
    }
    if (!formData.originAddress.city || !formData.destinationAddress.city) {
      Alert.alert("Error", "Please select departure and destination locations");
      return false;
    }
    if (!formData.transportMode) {
      Alert.alert("Error", "Please select a transport mode");
      return false;
    }
    if (formData.acceptedItemTypes.length === 0) {
      Alert.alert("Error", "Please select at least one accepted item type");
      return false;
    }
    return true;
  };

  const handlePreview = () => {
    if (!validateForm()) return;
    setShowPreview(true);
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const departureDateTime = combineDateTime(
        formData.departureDate,
        formData.departureTime
      );
      const arrivalDateTime = combineDateTime(
        formData.arrivalDate,
        formData.arrivalTime
      );

      const tripData = {
        userId,
        tripName: formData.tripName,
        description: formData.description,
        originAddress: formData.originAddress,
        destinationAddress: formData.destinationAddress,
        departureDate: departureDateTime.toISOString(),
        arrivalDate: arrivalDateTime.toISOString(),
        availableSpace: formData.availableSpace ? parseFloat(formData.availableSpace) : 0,
        maxWeight: formData.maxWeight ? parseFloat(formData.maxWeight) : undefined,
        transportMode: formData.transportMode,
        acceptedItemTypes: formData.acceptedItemTypes,
        suggestedReward: formData.suggestedReward ? parseFloat(formData.suggestedReward) : undefined,
      };

      const response = await axios.post(`${TRIPS_URL}/create`, tripData);

      Alert.alert("Success", "Trip posted successfully!", [
        {
          text: "OK",
          onPress: () => {
            router.replace({
              pathname: "/(main)/TravelerDashboardScreen",
              params: { userId },
            });
          },
        },
      ]);
    } catch (error) {
      console.error("Post trip error:", error);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to post trip"
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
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

  const handleDateSelect = (day, monthDate, type) => {
    const selectedDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), day);
    if (type === 'departure') {
      setFormData({ ...formData, departureDate: selectedDate });
      setShowDepartureDatePicker(false);
    } else {
      setFormData({ ...formData, arrivalDate: selectedDate });
      setShowArrivalDatePicker(false);
    }
  };

  const navigateMonth = (direction, type) => {
    if (type === 'departure') {
      const newMonth = new Date(departureCalendarMonth);
      newMonth.setMonth(newMonth.getMonth() + direction);
      setDepartureCalendarMonth(newMonth);
    } else {
      const newMonth = new Date(arrivalCalendarMonth);
      newMonth.setMonth(newMonth.getMonth() + direction);
      setArrivalCalendarMonth(newMonth);
    }
  };

  const formatMonthYear = (date) => {
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  // Time counter functions
  const adjustTime = (type, field, direction, currentTime) => {
    const newTime = new Date(currentTime);
    if (field === 'hours') {
      const newHours = newTime.getHours() + direction;
      if (newHours >= 0 && newHours < 24) {
        newTime.setHours(newHours);
      } else if (newHours < 0) {
        newTime.setHours(23);
      } else if (newHours >= 24) {
        newTime.setHours(0);
      }
    } else {
      const currentMinutes = newTime.getMinutes();
      const currentHours = newTime.getHours();
      const newMinutes = currentMinutes + direction;
      
      if (newMinutes >= 0 && newMinutes < 60) {
        newTime.setMinutes(newMinutes);
      } else if (newMinutes < 0) {
        newTime.setMinutes(59);
        const newHours = currentHours - 1;
        if (newHours < 0) {
          newTime.setHours(23);
        } else {
          newTime.setHours(newHours);
        }
      } else if (newMinutes >= 60) {
        newTime.setMinutes(0);
        const newHours = currentHours + 1;
        if (newHours >= 24) {
          newTime.setHours(0);
        } else {
          newTime.setHours(newHours);
        }
      }
    }
    
    if (type === 'departure') {
      setFormData({ ...formData, departureTime: newTime });
    } else {
      setFormData({ ...formData, arrivalTime: newTime });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Post Trip Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}
      >
        {/* Trip Name */}
        <View style={styles.section}>
          <Text style={styles.label}>Trip Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., New York to Los Angeles"
            value={formData.tripName}
            onChangeText={(text) => setFormData({ ...formData, tripName: text })}
            placeholderTextColor="#999"
          />
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.label}>Description (Optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add any additional details about your trip..."
            value={formData.description}
            onChangeText={(text) =>
              setFormData({ ...formData, description: text })
            }
            multiline
            numberOfLines={4}
            placeholderTextColor="#999"
            textAlignVertical="top"
          />
        </View>

        {/* Departure Location */}
        <View style={styles.section}>
          <Text style={styles.label}>Departure *</Text>
          <View style={styles.locationContainer}>
            <TextInput
              style={[styles.input, styles.locationInput]}
              placeholder="Search or select on map"
              value={originSearchText}
              onChangeText={setOriginSearchText}
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => handleGetCurrentLocation("origin")}
            >
              <Ionicons name="location" size={20} color="#373A5A" />
            </TouchableOpacity>
          </View>
          {formData.originAddress.city && (
            <Text style={styles.selectedLocation}>
              {formData.originAddress.street}, {formData.originAddress.city},{" "}
              {formData.originAddress.state}
            </Text>
          )}
        </View>

        {/* Destination Location */}
        <View style={styles.section}>
          <Text style={styles.label}>Destination *</Text>
          <View style={styles.locationContainer}>
            <TextInput
              style={[styles.input, styles.locationInput]}
              placeholder="Search or select on map"
              value={destinationSearchText}
              onChangeText={setDestinationSearchText}
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => handleGetCurrentLocation("destination")}
            >
              <Ionicons name="location" size={20} color="#373A5A" />
            </TouchableOpacity>
          </View>
          {formData.destinationAddress.city && (
            <Text style={styles.selectedLocation}>
              {formData.destinationAddress.street},{" "}
              {formData.destinationAddress.city},{" "}
              {formData.destinationAddress.state}
            </Text>
          )}
        </View>

        {/* Departure Date & Time */}
        <View style={styles.section}>
          <Text style={styles.label}>Departure Date & Time *</Text>
          <View style={styles.dateTimeRow}>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowDepartureDatePicker(true)}
            >
              <Ionicons name="calendar" size={20} color="#373A5A" />
              <Text style={styles.dateTimeText}>
                {formatDate(formData.departureDate)}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowDepartureTimePicker(true)}
            >
              <Ionicons name="time" size={20} color="#373A5A" />
              <Text style={styles.dateTimeText}>
                {formatTime(formData.departureTime)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Arrival Date & Time */}
        <View style={styles.section}>
          <Text style={styles.label}>Arrival Date & Time *</Text>
          <View style={styles.dateTimeRow}>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowArrivalDatePicker(true)}
            >
              <Ionicons name="calendar" size={20} color="#373A5A" />
              <Text style={styles.dateTimeText}>
                {formatDate(formData.arrivalDate)}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowArrivalTimePicker(true)}
            >
              <Ionicons name="time" size={20} color="#373A5A" />
              <Text style={styles.dateTimeText}>
                {formatTime(formData.arrivalTime)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Available Carrying Space */}
        <View style={styles.section}>
          <Text style={styles.label}>Available Carrying Space *</Text>
          <View style={styles.spaceRow}>
            <View style={styles.spaceInputContainer}>
              <Text style={styles.spaceLabel}>Volume (L)</Text>
              <TextInput
                style={styles.spaceInput}
                placeholder="0"
                value={formData.availableSpace}
                onChangeText={(text) =>
                  setFormData({ ...formData, availableSpace: text })
                }
                keyboardType="decimal-pad"
                placeholderTextColor="#999"
              />
            </View>
            <View style={styles.spaceInputContainer}>
              <Text style={styles.spaceLabel}>Max Weight (kg)</Text>
              <TextInput
                style={styles.spaceInput}
                placeholder="0"
                value={formData.maxWeight}
                onChangeText={(text) =>
                  setFormData({ ...formData, maxWeight: text })
                }
                keyboardType="decimal-pad"
                placeholderTextColor="#999"
              />
            </View>
          </View>
        </View>

        {/* Transport Mode */}
        <View style={styles.section}>
          <Text style={styles.label}>Transport Mode *</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => setShowTransportModePicker(true)}
          >
            <Text
              style={
                formData.transportMode
                  ? styles.dropdownText
                  : styles.placeholder
              }
            >
              {formData.transportMode
                ? TRANSPORT_MODES.find((m) => m.value === formData.transportMode)
                    ?.label
                : "Select Transport Mode"}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#999" />
          </TouchableOpacity>
        </View>

        {/* Accepted Item Types */}
        <View style={styles.section}>
          <Text style={styles.label}>Accepted Item Types *</Text>
          <View style={styles.itemTypesContainer}>
            {ITEM_TYPES.map((itemType) => (
              <TouchableOpacity
                key={itemType}
                style={[
                  styles.itemTypeChip,
                  formData.acceptedItemTypes.includes(itemType) &&
                    styles.itemTypeChipActive,
                ]}
                onPress={() => handleToggleItemType(itemType)}
              >
                <Text
                  style={[
                    styles.itemTypeText,
                    formData.acceptedItemTypes.includes(itemType) &&
                      styles.itemTypeTextActive,
                  ]}
                >
                  {itemType.charAt(0).toUpperCase() + itemType.slice(1)}
                </Text>
                {formData.acceptedItemTypes.includes(itemType) && (
                  <Ionicons name="checkmark" size={16} color="#fff" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Suggested Reward */}
        <View style={styles.section}>
          <Text style={styles.label}>Suggested Reward (Optional)</Text>
          <View style={styles.currencyContainer}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={[styles.input, styles.currencyInput]}
              placeholder="0.00"
              value={formData.suggestedReward}
              onChangeText={(text) =>
                setFormData({ ...formData, suggestedReward: text })
              }
              keyboardType="decimal-pad"
              placeholderTextColor="#999"
            />
          </View>
        </View>

      </ScrollView>

      {/* Bottom Navigation - Action Buttons */}
      <SafeAreaView style={styles.bottomNavContainer} edges={["bottom"]}>
        <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.button, styles.previewButton]}
          onPress={handlePreview}
        >
          <Ionicons name="eye" size={20} color="#373A5A" />
          <Text style={styles.previewButtonText}>Preview</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.submitButton]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.submitButtonText}>Post Trip</Text>
            </>
          )}
        </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Modern Calendar Date Picker - Departure */}
      {showDepartureDatePicker && (
        <Modal
          visible={showDepartureDatePicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowDepartureDatePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Departure Date</Text>
                <TouchableOpacity onPress={() => setShowDepartureDatePicker(false)}>
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              
              {/* Calendar Navigation */}
              <View style={styles.calendarHeader}>
                <TouchableOpacity
                  style={styles.calendarNavButton}
                  onPress={() => navigateMonth(-1, 'departure')}
                >
                  <Ionicons name="chevron-back" size={24} color="#373A5A" />
                </TouchableOpacity>
                <Text style={styles.calendarMonthYear}>
                  {formatMonthYear(departureCalendarMonth)}
                </Text>
                <TouchableOpacity
                  style={styles.calendarNavButton}
                  onPress={() => navigateMonth(1, 'departure')}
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
                  {getCalendarDays(departureCalendarMonth).map((day, index) => {
                    if (day === null) {
                      return <View key={index} style={styles.calendarDay} />;
                    }
                    
                    const dayDate = new Date(
                      departureCalendarMonth.getFullYear(),
                      departureCalendarMonth.getMonth(),
                      day
                    );
                    const isSelected = isSameDay(dayDate, formData.departureDate);
                    const isTodayDate = isToday(day, departureCalendarMonth);

                    return (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.calendarDay,
                          isTodayDate && styles.calendarDayToday,
                          isSelected && styles.calendarDaySelected,
                        ]}
                        onPress={() => handleDateSelect(day, departureCalendarMonth, 'departure')}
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

      {/* Modern Calendar Date Picker - Arrival */}
      {showArrivalDatePicker && (
        <Modal
          visible={showArrivalDatePicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowArrivalDatePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Arrival Date</Text>
                <TouchableOpacity onPress={() => setShowArrivalDatePicker(false)}>
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              
              {/* Calendar Navigation */}
              <View style={styles.calendarHeader}>
                <TouchableOpacity
                  style={styles.calendarNavButton}
                  onPress={() => navigateMonth(-1, 'arrival')}
                >
                  <Ionicons name="chevron-back" size={24} color="#373A5A" />
                </TouchableOpacity>
                <Text style={styles.calendarMonthYear}>
                  {formatMonthYear(arrivalCalendarMonth)}
                </Text>
                <TouchableOpacity
                  style={styles.calendarNavButton}
                  onPress={() => navigateMonth(1, 'arrival')}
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
                  {getCalendarDays(arrivalCalendarMonth).map((day, index) => {
                    if (day === null) {
                      return <View key={index} style={styles.calendarDay} />;
                    }
                    
                    const dayDate = new Date(
                      arrivalCalendarMonth.getFullYear(),
                      arrivalCalendarMonth.getMonth(),
                      day
                    );
                    const isSelected = isSameDay(dayDate, formData.arrivalDate);
                    const isTodayDate = isToday(day, arrivalCalendarMonth);

                    return (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.calendarDay,
                          isTodayDate && styles.calendarDayToday,
                          isSelected && styles.calendarDaySelected,
                        ]}
                        onPress={() => handleDateSelect(day, arrivalCalendarMonth, 'arrival')}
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

      {/* Counter Timer Time Picker - Departure */}
      {showDepartureTimePicker && (
        <Modal
          visible={showDepartureTimePicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowDepartureTimePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Departure Time</Text>
                <TouchableOpacity onPress={() => setShowDepartureTimePicker(false)}>
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.timePickerContainer}>
                {/* Hours Counter */}
                <View style={styles.timeCounter}>
                  <Text style={styles.timeLabel}>Hours</Text>
                  <View style={styles.counterWrapper}>
                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => adjustTime('departure', 'hours', 1, formData.departureTime)}
                    >
                      <Ionicons name="chevron-up" size={24} color="#373A5A" />
                    </TouchableOpacity>
                    <View style={styles.counterDisplay}>
                      <Text style={styles.counterText}>
                        {formData.departureTime.getHours().toString().padStart(2, '0')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => adjustTime('departure', 'hours', -1, formData.departureTime)}
                    >
                      <Ionicons name="chevron-down" size={24} color="#373A5A" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Separator */}
                <View style={styles.timeSeparator}>
                  <Text style={styles.timeSeparatorText}>:</Text>
                </View>

                {/* Minutes Counter */}
                <View style={styles.timeCounter}>
                  <Text style={styles.timeLabel}>Minutes</Text>
                  <View style={styles.counterWrapper}>
                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => adjustTime('departure', 'minutes', 1, formData.departureTime)}
                    >
                      <Ionicons name="chevron-up" size={24} color="#373A5A" />
                    </TouchableOpacity>
                    <View style={styles.counterDisplay}>
                      <Text style={styles.counterText}>
                        {formData.departureTime.getMinutes().toString().padStart(2, '0')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => adjustTime('departure', 'minutes', -1, formData.departureTime)}
                    >
                      <Ionicons name="chevron-down" size={24} color="#373A5A" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Time Display */}
              <View style={styles.timeDisplayContainer}>
                <Text style={styles.timeDisplayText}>
                  {formatTime(formData.departureTime)}
                </Text>
              </View>

              {/* Confirm Button */}
              <TouchableOpacity
                style={styles.timeConfirmButton}
                onPress={() => setShowDepartureTimePicker(false)}
              >
                <Text style={styles.timeConfirmButtonText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Counter Timer Time Picker - Arrival */}
      {showArrivalTimePicker && (
        <Modal
          visible={showArrivalTimePicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowArrivalTimePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Arrival Time</Text>
                <TouchableOpacity onPress={() => setShowArrivalTimePicker(false)}>
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.timePickerContainer}>
                {/* Hours Counter */}
                <View style={styles.timeCounter}>
                  <Text style={styles.timeLabel}>Hours</Text>
                  <View style={styles.counterWrapper}>
                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => adjustTime('arrival', 'hours', 1, formData.arrivalTime)}
                    >
                      <Ionicons name="chevron-up" size={24} color="#373A5A" />
                    </TouchableOpacity>
                    <View style={styles.counterDisplay}>
                      <Text style={styles.counterText}>
                        {formData.arrivalTime.getHours().toString().padStart(2, '0')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => adjustTime('arrival', 'hours', -1, formData.arrivalTime)}
                    >
                      <Ionicons name="chevron-down" size={24} color="#373A5A" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Separator */}
                <View style={styles.timeSeparator}>
                  <Text style={styles.timeSeparatorText}>:</Text>
                </View>

                {/* Minutes Counter */}
                <View style={styles.timeCounter}>
                  <Text style={styles.timeLabel}>Minutes</Text>
                  <View style={styles.counterWrapper}>
                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => adjustTime('arrival', 'minutes', 1, formData.arrivalTime)}
                    >
                      <Ionicons name="chevron-up" size={24} color="#373A5A" />
                    </TouchableOpacity>
                    <View style={styles.counterDisplay}>
                      <Text style={styles.counterText}>
                        {formData.arrivalTime.getMinutes().toString().padStart(2, '0')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => adjustTime('arrival', 'minutes', -1, formData.arrivalTime)}
                    >
                      <Ionicons name="chevron-down" size={24} color="#373A5A" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Time Display */}
              <View style={styles.timeDisplayContainer}>
                <Text style={styles.timeDisplayText}>
                  {formatTime(formData.arrivalTime)}
                </Text>
              </View>

              {/* Confirm Button */}
              <TouchableOpacity
                style={styles.timeConfirmButton}
                onPress={() => setShowArrivalTimePicker(false)}
              >
                <Text style={styles.timeConfirmButtonText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Transport Mode Picker Modal */}
      <Modal
        visible={showTransportModePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowTransportModePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Transport Mode</Text>
              <TouchableOpacity onPress={() => setShowTransportModePicker(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {TRANSPORT_MODES.map((mode) => (
                <TouchableOpacity
                  key={mode.value}
                  style={[
                    styles.modalOption,
                    formData.transportMode === mode.value &&
                      styles.modalOptionActive,
                  ]}
                  onPress={() => {
                    setFormData({ ...formData, transportMode: mode.value });
                    setShowTransportModePicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      formData.transportMode === mode.value &&
                        styles.modalOptionTextActive,
                    ]}
                  >
                    {mode.label}
                  </Text>
                  {formData.transportMode === mode.value && (
                    <Ionicons name="checkmark" size={20} color="#373A5A" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Preview Modal */}
      <Modal
        visible={showPreview}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPreview(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Trip Preview</Text>
              <TouchableOpacity onPress={() => setShowPreview(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <View style={styles.previewSection}>
                <Text style={styles.previewLabel}>Trip Name</Text>
                <Text style={styles.previewValue}>{formData.tripName}</Text>
              </View>
              <View style={styles.previewSection}>
                <Text style={styles.previewLabel}>Route</Text>
                <Text style={styles.previewValue}>
                  {formData.originAddress.city || "Origin"} →{" "}
                  {formData.destinationAddress.city || "Destination"}
                </Text>
              </View>
              <View style={styles.previewSection}>
                <Text style={styles.previewLabel}>Departure</Text>
                <Text style={styles.previewValue}>
                  {formatDate(formData.departureDate)} at{" "}
                  {formatTime(formData.departureTime)}
                </Text>
              </View>
              <View style={styles.previewSection}>
                <Text style={styles.previewLabel}>Arrival</Text>
                <Text style={styles.previewValue}>
                  {formatDate(formData.arrivalDate)} at{" "}
                  {formatTime(formData.arrivalTime)}
                </Text>
              </View>
              <View style={styles.previewSection}>
                <Text style={styles.previewLabel}>Transport Mode</Text>
                <Text style={styles.previewValue}>
                  {TRANSPORT_MODES.find((m) => m.value === formData.transportMode)
                    ?.label || "Not selected"}
                </Text>
              </View>
              <View style={styles.previewSection}>
                <Text style={styles.previewLabel}>Available Space</Text>
                <Text style={styles.previewValue}>
                  {formData.availableSpace || "0"} L, Max Weight:{" "}
                  {formData.maxWeight || "0"} kg
                </Text>
              </View>
              <View style={styles.previewSection}>
                <Text style={styles.previewLabel}>Accepted Item Types</Text>
                <Text style={styles.previewValue}>
                  {formData.acceptedItemTypes.length > 0
                    ? formData.acceptedItemTypes
                        .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
                        .join(", ")
                    : "None selected"}
                </Text>
              </View>
              {formData.suggestedReward && (
                <View style={styles.previewSection}>
                  <Text style={styles.previewLabel}>Suggested Reward</Text>
                  <Text style={styles.previewValue}>
                    ${parseFloat(formData.suggestedReward || 0).toFixed(2)}
                  </Text>
                </View>
              )}
            </ScrollView>
            <View style={styles.previewActions}>
              <TouchableOpacity
                style={[styles.button, styles.previewButton]}
                onPress={() => setShowPreview(false)}
              >
                <Text style={styles.previewButtonText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.submitButton]}
                onPress={() => {
                  setShowPreview(false);
                  handleSubmit();
                }}
              >
                <Text style={styles.submitButtonText}>Confirm & Post</Text>
              </TouchableOpacity>
            </View>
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
  section: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#000",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  locationContainer: {
    flexDirection: "row",
    gap: 8,
  },
  locationInput: {
    flex: 1,
  },
  locationButton: {
    width: 48,
    height: 48,
    backgroundColor: "#fff",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  selectedLocation: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
    fontStyle: "italic",
  },
  dateTimeRow: {
    flexDirection: "row",
    gap: 12,
  },
  dateTimeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  dateTimeText: {
    fontSize: 14,
    color: "#000",
    fontWeight: "500",
  },
  spaceRow: {
    flexDirection: "row",
    gap: 12,
  },
  spaceInputContainer: {
    flex: 1,
  },
  spaceLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  spaceInput: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#000",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  dropdownText: {
    fontSize: 14,
    color: "#000",
  },
  placeholder: {
    fontSize: 14,
    color: "#999",
  },
  itemTypesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  itemTypeChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    gap: 6,
  },
  itemTypeChipActive: {
    backgroundColor: "#373A5A",
    borderColor: "#373A5A",
  },
  itemTypeText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  itemTypeTextActive: {
    color: "#fff",
  },
  currencyContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    paddingLeft: 12,
  },
  currencyInput: {
    flex: 1,
    borderWidth: 0,
    paddingLeft: 4,
  },
  bottomNavContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  bottomNav: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
  },
  previewButton: {
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  previewButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#373A5A",
  },
  submitButton: {
    backgroundColor: "#373A5A",
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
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
    maxHeight: "80%",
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
  modalOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  modalOptionActive: {
    backgroundColor: "#f0f0f5",
  },
  modalOptionText: {
    fontSize: 16,
    color: "#000",
  },
  modalOptionTextActive: {
    fontWeight: "600",
    color: "#373A5A",
  },
  previewSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  previewLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  previewValue: {
    fontSize: 16,
    color: "#000",
    fontWeight: "500",
  },
  previewActions: {
    flexDirection: "row",
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  dateInputContainer: {
    padding: 20,
  },
  dateHint: {
    fontSize: 12,
    color: "#999",
    marginTop: 8,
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
  // Time Counter Styles
  timePickerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  timeCounter: {
    alignItems: "center",
    flex: 1,
  },
  timeLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 16,
    textTransform: "uppercase",
  },
  counterWrapper: {
    alignItems: "center",
    gap: 8,
  },
  counterButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#f5f5f5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  counterDisplay: {
    width: 80,
    height: 100,
    backgroundColor: "#fff",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#373A5A",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  counterText: {
    fontSize: 36,
    fontWeight: "700",
    color: "#373A5A",
  },
  timeSeparator: {
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  timeSeparatorText: {
    fontSize: 36,
    fontWeight: "700",
    color: "#373A5A",
  },
  timeDisplayContainer: {
    alignItems: "center",
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    marginHorizontal: 20,
  },
  timeDisplayText: {
    fontSize: 24,
    fontWeight: "600",
    color: "#373A5A",
  },
  timeConfirmButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    margin: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  timeConfirmButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
});
