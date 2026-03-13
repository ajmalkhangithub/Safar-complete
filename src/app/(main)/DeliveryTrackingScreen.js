import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const DELIVERY_URL = `${BASE_URL}/delivery`;
const MESSAGES_URL = `${BASE_URL}/messages`;

export default function DeliveryTrackingScreen() {
  const router = useRouter();
  const { userId, packageId, bookingId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [trackingData, setTrackingData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeData, setDisputeData] = useState({
    disputeType: "",
    title: "",
    description: "",
    evidence: [],
  });
  const scrollViewRef = useRef(null);
  const messagesScrollRef = useRef(null);

  useEffect(() => {
    if (packageId) {
      fetchTrackingData();
      fetchMessages();
      // Poll for updates every 5 seconds
      const interval = setInterval(() => {
        fetchMessages();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [packageId, bookingId]);

  const fetchTrackingData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${DELIVERY_URL}/package/${packageId}?userId=${userId}`
      );
      setTrackingData(response.data.data);
    } catch (error) {
      console.error("Fetch tracking data error:", error);
      Alert.alert("Error", "Failed to load delivery tracking");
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
      // Auto-scroll to bottom of messages
      setTimeout(() => {
        messagesScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error("Fetch messages error:", error);
    }
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !bookingId) return;

    setSendingMessage(true);
    try {
      const receiverId =
        trackingData?.booking?.senderId?._id?.toString() === userId
          ? trackingData.booking.travelerId._id
          : trackingData.booking.senderId._id;

      if (!receiverId) {
        Alert.alert("Error", "Receiver information not available");
        return;
      }

      const response = await axios.post(`${MESSAGES_URL}/${userId}/send`, {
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

  const handleUpdateStatus = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await axios.patch(`${DELIVERY_URL}/package/${packageId}/status`, {
        status: newStatus,
        userId,
      });
      fetchTrackingData();
      Alert.alert("Success", "Status updated successfully");
    } catch (error) {
      console.error("Update status error:", error);
      Alert.alert("Error", "Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera roll permissions");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      const newEvidence = [...disputeData.evidence];
      result.assets.forEach((asset) => {
        newEvidence.push(asset.uri);
      });
      setDisputeData({ ...disputeData, evidence: newEvidence });
    }
  };

  const handleSubmitDispute = async () => {
    if (!disputeData.disputeType || !disputeData.title || !disputeData.description) {
      Alert.alert("Error", "Please fill all required fields");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("bookingId", bookingId);
      formData.append("disputeType", disputeData.disputeType);
      formData.append("title", disputeData.title);
      formData.append("description", disputeData.description);

      disputeData.evidence.forEach((uri, index) => {
        formData.append("evidence", {
          uri,
          type: "image/jpeg",
          name: `evidence_${index}.jpg`,
        });
      });

      await axios.post(`${DELIVERY_URL}/${userId}/dispute`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      Alert.alert("Success", "Dispute report submitted successfully");
      setShowDisputeModal(false);
      setDisputeData({
        disputeType: "",
        title: "",
        description: "",
        evidence: [],
      });
    } catch (error) {
      console.error("Submit dispute error:", error);
      Alert.alert("Error", "Failed to submit dispute report");
    }
  };

  const getStatusColor = (status) => {
    const colorMap = {
      received: "#FFA500",
      en_route: "#2196F3",
      delivered: "#4CAF50",
    };
    return colorMap[status] || "#666";
  };

  const getStatusIcon = (status) => {
    const iconMap = {
      received: "checkmark-circle",
      en_route: "airplane",
      delivered: "checkmark-done-circle",
    };
    return iconMap[status] || "help-circle";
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

  const isTraveler =
    trackingData?.booking?.travelerId?._id?.toString() === userId;

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Delivery Tracking</Text>
          <View style={{ width: 24 }} />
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
        <Text style={styles.headerTitle}>Delivery Tracking</Text>
        <TouchableOpacity onPress={() => setShowDisputeModal(true)}>
          <Ionicons name="flag-outline" size={24} color="#F44336" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={90}
      >
        <ScrollView
          ref={scrollViewRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          {/* Status Section */}
          {trackingData && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Delivery Status</Text>
              <View style={styles.statusCard}>
                <View style={styles.statusHeader}>
                  <Ionicons
                    name={getStatusIcon(trackingData.currentStatus)}
                    size={32}
                    color={getStatusColor(trackingData.currentStatus)}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(trackingData.currentStatus) },
                    ]}
                  >
                    {trackingData.currentStatus
                      .split("_")
                      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(" ")}
                  </Text>
                </View>

                {/* Status Timeline */}
                <View style={styles.timeline}>
                  {trackingData.statusHistory?.map((statusItem, index) => (
                    <View key={index} style={styles.timelineItem}>
                      <View
                        style={[
                          styles.timelineDot,
                          {
                            backgroundColor: getStatusColor(statusItem.status),
                          },
                        ]}
                      />
                      <View style={styles.timelineContent}>
                        <Text style={styles.timelineLabel}>
                          {statusItem.label}
                        </Text>
                        <Text style={styles.timelineDate}>
                          {formatDate(statusItem.timestamp)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>

                {/* Status Update Buttons (for traveler) */}
                {isTraveler && (
                  <TouchableOpacity
                    style={[styles.statusButton, styles.manageButton]}
                    onPress={() =>
                      router.push({
                        pathname: "/(main)/DeliveryStatusManagementScreen",
                        params: {
                          userId,
                          packageId: trackingData.package?._id || packageId,
                          bookingId: trackingData.booking?._id || bookingId,
                        },
                      })
                    }
                  >
                    <Ionicons name="settings" size={20} color="#fff" />
                    <Text style={styles.statusButtonText}>
                      Manage Delivery Status
                    </Text>
                  </TouchableOpacity>
                )}
                {trackingData.currentStatus === "delivered" && !isTraveler && (
                  <TouchableOpacity
                    style={[styles.statusButton, styles.reviewButton]}
                    onPress={() =>
                      router.push({
                        pathname: "/(main)/PostDeliveryScreen",
                        params: {
                          userId,
                          bookingId: trackingData.booking?._id || bookingId,
                        },
                      })
                    }
                  >
                    <Ionicons name="star" size={20} color="#fff" />
                    <Text style={styles.statusButtonText}>
                      Leave Review
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Package Info */}
          {trackingData?.package && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Package Details</Text>
              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>Package Name</Text>
                <Text style={styles.infoValue}>
                  {trackingData.package.packageName}
                </Text>
                <Text style={styles.infoLabel}>Tracking Number</Text>
                <Text style={styles.infoValue}>
                  {trackingData.package.trackingNumber}
                </Text>
                {trackingData.package.weight && (
                  <>
                    <Text style={styles.infoLabel}>Weight</Text>
                    <Text style={styles.infoValue}>
                      {trackingData.package.weight} kg
                    </Text>
                  </>
                )}
              </View>
            </View>
          )}

          {/* Contact Info */}
          {trackingData?.booking && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {isTraveler ? "Sender" : "Traveler"} Contact
              </Text>
              <View style={styles.infoCard}>
                <Text style={styles.infoValue}>
                  {isTraveler
                    ? trackingData.booking.senderId?.name
                    : trackingData.booking.travelerId?.name}
                </Text>
                <Text style={styles.infoLabel}>
                  {isTraveler
                    ? trackingData.booking.senderId?.email
                    : trackingData.booking.travelerId?.email}
                </Text>
                <Text style={styles.infoLabel}>
                  {isTraveler
                    ? trackingData.booking.senderId?.phone
                    : trackingData.booking.travelerId?.phone}
                </Text>
              </View>
            </View>
          )}

          {/* Chat Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Chat with {isTraveler ? "Sender" : "Traveler"}</Text>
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

      {/* Dispute Modal */}
      {showDisputeModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Report Dispute</Text>
              <TouchableOpacity onPress={() => setShowDisputeModal(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Dispute Type *</Text>
              <View style={styles.disputeTypeContainer}>
                {[
                  "damage",
                  "delay",
                  "lost",
                  "wrong_delivery",
                  "payment_issue",
                  "other",
                ].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.disputeTypeButton,
                      disputeData.disputeType === type &&
                        styles.disputeTypeButtonActive,
                    ]}
                    onPress={() =>
                      setDisputeData({ ...disputeData, disputeType: type })
                    }
                  >
                    <Text
                      style={[
                        styles.disputeTypeText,
                        disputeData.disputeType === type &&
                          styles.disputeTypeTextActive,
                      ]}
                    >
                      {type.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Title *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter dispute title"
                value={disputeData.title}
                onChangeText={(text) =>
                  setDisputeData({ ...disputeData, title: text })
                }
              />

              <Text style={styles.inputLabel}>Description *</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Describe the issue in detail"
                value={disputeData.description}
                onChangeText={(text) =>
                  setDisputeData({ ...disputeData, description: text })
                }
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              <Text style={styles.inputLabel}>Evidence (Optional)</Text>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={handlePickImage}
              >
                <Ionicons name="camera" size={20} color="#373A5A" />
                <Text style={styles.uploadButtonText}>Upload Photos</Text>
              </TouchableOpacity>

              {disputeData.evidence.length > 0 && (
                <View style={styles.evidenceContainer}>
                  {disputeData.evidence.map((uri, index) => (
                    <View key={index} style={styles.evidenceItem}>
                      <Image source={{ uri }} style={styles.evidenceImage} />
                      <TouchableOpacity
                        style={styles.removeEvidence}
                        onPress={() => {
                          const newEvidence = disputeData.evidence.filter(
                            (_, i) => i !== index
                          );
                          setDisputeData({
                            ...disputeData,
                            evidence: newEvidence,
                          });
                        }}
                      >
                        <Ionicons name="close-circle" size={24} color="#F44336" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmitDispute}
              >
                <Text style={styles.submitButtonText}>Submit Dispute</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      )}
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
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  statusText: {
    fontSize: 20,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  timeline: {
    marginTop: 12,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
    marginRight: 12,
  },
  timelineContent: {
    flex: 1,
  },
  timelineLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  timelineDate: {
    fontSize: 12,
    color: "#666",
  },
  statusButtons: {
    marginTop: 16,
    gap: 8,
  },
  statusButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  enRouteButton: {
    backgroundColor: "#2196F3",
  },
  deliveredButton: {
    backgroundColor: "#4CAF50",
  },
  manageButton: {
    backgroundColor: "#373A5A",
  },
  reviewButton: {
    backgroundColor: "#FFA500",
    marginTop: 8,
  },
  statusButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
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
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    width: "90%",
    maxHeight: "80%",
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginTop: 12,
    marginBottom: 8,
  },
  disputeTypeContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  disputeTypeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  disputeTypeButtonActive: {
    backgroundColor: "#373A5A",
    borderColor: "#373A5A",
  },
  disputeTypeText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  disputeTypeTextActive: {
    color: "#fff",
  },
  textInput: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#000",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  textArea: {
    minHeight: 100,
  },
  uploadButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    gap: 8,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
  },
  evidenceContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  evidenceItem: {
    position: "relative",
    width: 80,
    height: 80,
  },
  evidenceImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  removeEvidence: {
    position: "absolute",
    top: -8,
    right: -8,
  },
  submitButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 20,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
});
