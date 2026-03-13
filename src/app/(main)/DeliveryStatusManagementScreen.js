import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const DELIVERY_STATUS_URL = `${BASE_URL}/delivery-status`;
const MESSAGES_URL = `${BASE_URL}/messages`;

const DELIVERY_STATUSES = [
  { value: "received", label: "Received", icon: "checkmark-circle", color: "#FFA500" },
  { value: "en_route", label: "En Route", icon: "airplane", color: "#2196F3" },
  { value: "delivered", label: "Delivered", icon: "checkmark-done-circle", color: "#4CAF50" },
];

export default function DeliveryStatusManagementScreen() {
  const router = useRouter();
  const { userId, packageId, bookingId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [deliveryData, setDeliveryData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [proofPhoto, setProofPhoto] = useState(null);
  const [proofSignature, setProofSignature] = useState(null);
  const messagesScrollRef = useRef(null);

  useEffect(() => {
    if (packageId) {
      fetchDeliveryStatus();
      fetchMessages();
      // Poll for messages every 5 seconds
      const interval = setInterval(() => {
        fetchMessages();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [packageId, bookingId]);

  const fetchDeliveryStatus = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${DELIVERY_STATUS_URL}/package/${packageId}/status?userId=${userId}`
      );
      setDeliveryData(response.data.data);
      
      // Set existing proof of delivery if available
      if (response.data.data.proofOfDelivery) {
        if (response.data.data.proofOfDelivery.photo) {
          setProofPhoto(response.data.data.proofOfDelivery.photo);
        }
        if (response.data.data.proofOfDelivery.signature) {
          setProofSignature(response.data.data.proofOfDelivery.signature);
        }
      }
    } catch (error) {
      console.error("Fetch delivery status error:", error);
      Alert.alert("Error", "Failed to load delivery status");
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    if (!bookingId) return;
    try {
      const response = await axios.get(
        `${MESSAGES_URL}/booking/${bookingId}?userId=${userId}`
      );
      setMessages(response.data.data || []);
      setTimeout(() => {
        messagesScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error("Fetch messages error:", error);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    setUpdating(true);
    try {
      const formData = new FormData();
      formData.append("status", newStatus);
      formData.append("userId", userId);

      if (proofPhoto && !proofPhoto.startsWith("data:")) {
        formData.append("proofPhoto", {
          uri: proofPhoto,
          type: "image/jpeg",
          name: "proof_photo.jpg",
        });
      }

      if (proofSignature && !proofSignature.startsWith("data:")) {
        formData.append("proofSignature", {
          uri: proofSignature,
          type: "image/jpeg",
          name: "proof_signature.jpg",
        });
      }

      await axios.patch(
        `${DELIVERY_STATUS_URL}/package/${packageId}/status`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      Alert.alert("Success", "Delivery status updated successfully");
      fetchDeliveryStatus();
    } catch (error) {
      console.error("Update status error:", error);
      Alert.alert("Error", "Failed to update delivery status");
    } finally {
      setUpdating(false);
    }
  };

  const handlePickPhoto = async (type) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera roll permissions");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      if (type === "photo") {
        setProofPhoto(result.assets[0].uri);
      } else {
        setProofSignature(result.assets[0].uri);
      }
    }
  };

  const handleTakePhoto = async (type) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera permissions");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      if (type === "photo") {
        setProofPhoto(result.assets[0].uri);
      } else {
        setProofSignature(result.assets[0].uri);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !bookingId) return;

    setSendingMessage(true);
    try {
      const receiverId =
        deliveryData?.booking?.senderId?._id?.toString() || deliveryData?.booking?.senderId;

      if (!receiverId) {
        Alert.alert("Error", "Sender information not available");
        return;
      }

      await axios.post(`${MESSAGES_URL}/${userId}/send`, {
        bookingId,
        receiverId,
        message: messageText.trim(),
      });

      setMessageText("");
      fetchMessages();
    } catch (error) {
      console.error("Send message error:", error);
      Alert.alert("Error", "Failed to send message");
    } finally {
      setSendingMessage(false);
    }
  };

  const getStatusColor = (status) => {
    const statusObj = DELIVERY_STATUSES.find((s) => s.value === status);
    return statusObj?.color || "#666";
  };

  const getStatusIcon = (status) => {
    const statusObj = DELIVERY_STATUSES.find((s) => s.value === status);
    return statusObj?.icon || "help-circle";
  };

  const getNextStatus = (currentStatus) => {
    if (currentStatus === "received") return "en_route";
    if (currentStatus === "en_route") return "delivered";
    return null;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Delivery Status</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#373A5A" />
        </View>
      </SafeAreaView>
    );
  }

  const currentStatus = deliveryData?.currentStatus || "received";
  const nextStatus = getNextStatus(currentStatus);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Delivery Status</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={90}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Current Status */}
          {deliveryData && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Current Status</Text>
              <View style={styles.statusCard}>
                <View style={styles.statusHeader}>
                  <Ionicons
                    name={getStatusIcon(currentStatus)}
                    size={48}
                    color={getStatusColor(currentStatus)}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(currentStatus) },
                    ]}
                  >
                    {DELIVERY_STATUSES.find((s) => s.value === currentStatus)
                      ?.label || currentStatus}
                  </Text>
                </View>

                {/* Status Timeline */}
                <View style={styles.timeline}>
                  {DELIVERY_STATUSES.map((status, index) => {
                    const isCompleted =
                      DELIVERY_STATUSES.findIndex(
                        (s) => s.value === currentStatus
                      ) >= index;
                    const isCurrent = status.value === currentStatus;

                    return (
                      <View key={status.value} style={styles.timelineItem}>
                        <View
                          style={[
                            styles.timelineDot,
                            isCompleted && {
                              backgroundColor: status.color,
                            },
                            !isCompleted && { backgroundColor: "#ccc" },
                            isCurrent && styles.timelineDotActive,
                          ]}
                        />
                        <View style={styles.timelineContent}>
                          <Text
                            style={[
                              styles.timelineLabel,
                              isCompleted && styles.timelineLabelActive,
                            ]}
                          >
                            {status.label}
                          </Text>
                          {isCurrent && (
                            <Text style={styles.timelineCurrent}>Current</Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>
          )}

          {/* Package Info */}
          {deliveryData?.package && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Package Details</Text>
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>
                  {deliveryData.package.packageName}
                </Text>
                <Text style={styles.infoLabel}>Tracking Number</Text>
                <Text style={styles.infoValue}>
                  {deliveryData.package.trackingNumber}
                </Text>
                <View style={styles.infoRow}>
                  <Ionicons name="location" size={16} color="#666" />
                  <Text style={styles.infoText}>
                    {deliveryData.package.originAddress?.city || "Origin"} →{" "}
                    {deliveryData.package.destinationAddress?.city ||
                      "Destination"}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Update Status Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Update Delivery Status</Text>
            {nextStatus ? (
              <TouchableOpacity
                style={[
                  styles.updateStatusButton,
                  {
                    backgroundColor: getStatusColor(nextStatus),
                  },
                  updating && styles.updateStatusButtonDisabled,
                ]}
                onPress={() => handleUpdateStatus(nextStatus)}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons
                      name={getStatusIcon(nextStatus)}
                      size={24}
                      color="#fff"
                    />
                    <Text style={styles.updateStatusButtonText}>
                      Mark as{" "}
                      {DELIVERY_STATUSES.find((s) => s.value === nextStatus)
                        ?.label || nextStatus}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <View style={styles.completedCard}>
                <Ionicons name="checkmark-circle" size={32} color="#4CAF50" />
                <Text style={styles.completedText}>
                  Delivery completed successfully!
                </Text>
              </View>
            )}
          </View>

          {/* Proof of Delivery Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Proof of Delivery</Text>

            {/* Photo Upload */}
            <View style={styles.uploadSection}>
              <Text style={styles.uploadLabel}>Delivery Photo</Text>
              {proofPhoto ? (
                <View style={styles.imageContainer}>
                  <Image source={{ uri: proofPhoto }} style={styles.uploadedImage} />
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => setProofPhoto(null)}
                  >
                    <Ionicons name="close-circle" size={24} color="#F44336" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.uploadButtons}>
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={() => handleTakePhoto("photo")}
                  >
                    <Ionicons name="camera" size={20} color="#373A5A" />
                    <Text style={styles.uploadButtonText}>Take Photo</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={() => handlePickPhoto("photo")}
                  >
                    <Ionicons name="image" size={20} color="#373A5A" />
                    <Text style={styles.uploadButtonText}>Choose Photo</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Signature Upload */}
            <View style={styles.uploadSection}>
              <Text style={styles.uploadLabel}>Signature (Optional)</Text>
              {proofSignature ? (
                <View style={styles.imageContainer}>
                  <Image
                    source={{ uri: proofSignature }}
                    style={styles.uploadedImage}
                  />
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => setProofSignature(null)}
                  >
                    <Ionicons name="close-circle" size={24} color="#F44336" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.uploadButtons}>
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={() => handleTakePhoto("signature")}
                  >
                    <Ionicons name="camera" size={20} color="#373A5A" />
                    <Text style={styles.uploadButtonText}>Take Photo</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={() => handlePickPhoto("signature")}
                  >
                    <Ionicons name="image" size={20} color="#373A5A" />
                    <Text style={styles.uploadButtonText}>Choose Photo</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* Sender Info */}
          {deliveryData?.booking?.senderId && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Sender Contact</Text>
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>
                  {deliveryData.booking.senderId.name}
                </Text>
                <Text style={styles.infoText}>
                  {deliveryData.booking.senderId.email}
                </Text>
                {deliveryData.booking.senderId.phone && (
                  <Text style={styles.infoText}>
                    {deliveryData.booking.senderId.phone}
                  </Text>
                )}
              </View>
            </View>
          )}

          {/* Chat Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Chat with Sender</Text>
            <View style={styles.chatContainer}>
              <ScrollView
                style={styles.messagesList}
                ref={messagesScrollRef}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
              >
                {messages.length === 0 ? (
                  <View style={styles.emptyChat}>
                    <Text style={styles.emptyChatText}>
                      No messages yet. Start the conversation!
                    </Text>
                  </View>
                ) : (
                  messages.map((msg, index) => {
                    const isMyMessage =
                      msg.senderId._id?.toString() === userId ||
                      msg.senderId.toString() === userId;
                    return (
                      <View
                        key={msg._id || index}
                        style={[
                          styles.messageBubble,
                          isMyMessage
                            ? styles.myMessage
                            : styles.otherMessage,
                        ]}
                      >
                        <Text
                          style={[
                            styles.messageText,
                            isMyMessage && styles.myMessageText,
                          ]}
                        >
                          {msg.message}
                        </Text>
                        <Text
                          style={[
                            styles.messageTime,
                            isMyMessage && styles.myMessageTime,
                          ]}
                        >
                          {formatDate(msg.createdAt)}
                        </Text>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </View>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Message Input */}
        <View style={styles.messageInputContainer}>
          <TextInput
            style={styles.messageInput}
            placeholder="Type a message..."
            value={messageText}
            onChangeText={setMessageText}
            multiline
            placeholderTextColor="#999"
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!messageText.trim() || sendingMessage) &&
                styles.sendButtonDisabled,
            ]}
            onPress={handleSendMessage}
            disabled={!messageText.trim() || sendingMessage}
          >
            {sendingMessage ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Ionicons name="send" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  section: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  statusCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusHeader: {
    alignItems: "center",
    marginBottom: 24,
  },
  statusText: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 12,
    textTransform: "capitalize",
  },
  timeline: {
    marginTop: 12,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginTop: 4,
    marginRight: 12,
  },
  timelineDotActive: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  timelineContent: {
    flex: 1,
  },
  timelineLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ccc",
    marginBottom: 4,
  },
  timelineLabelActive: {
    color: "#000",
  },
  timelineCurrent: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
  },
  updateStatusButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  updateStatusButtonDisabled: {
    opacity: 0.6,
  },
  updateStatusButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },
  completedCard: {
    backgroundColor: "#E8F5E9",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
  },
  completedText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#4CAF50",
    marginTop: 12,
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: "#999",
    marginTop: 8,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
  },
  uploadSection: {
    marginBottom: 20,
  },
  uploadLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  uploadButtons: {
    flexDirection: "row",
    gap: 12,
  },
  uploadButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  imageContainer: {
    position: "relative",
    width: "100%",
    height: 200,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#fff",
  },
  uploadedImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  removeButton: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 12,
  },
  chatContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    height: 300,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  messagesList: {
    flex: 1,
    padding: 16,
  },
  emptyChat: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyChatText: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  messageBubble: {
    maxWidth: "75%",
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  myMessage: {
    backgroundColor: "#373A5A",
    alignSelf: "flex-end",
  },
  otherMessage: {
    backgroundColor: "#e0e0e0",
    alignSelf: "flex-start",
  },
  messageText: {
    fontSize: 14,
    color: "#000",
    marginBottom: 4,
  },
  myMessageText: {
    color: "#fff",
  },
  messageTime: {
    fontSize: 10,
    color: "#666",
  },
  myMessageTime: {
    color: "#ccc",
  },
  messageInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    gap: 8,
  },
  messageInput: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: "#000",
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#373A5A",
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});
