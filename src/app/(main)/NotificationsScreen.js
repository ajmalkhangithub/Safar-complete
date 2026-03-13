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

export default function NotificationsScreen() {
  const router = useRouter();

  const notifications = [
    {
      id: 1,
      type: "delivery",
      icon: "checkmark-circle",
      iconColor: "#4CAF50",
      title: "Package Delivered",
      message: "Your package ORD123456 has been delivered successfully",
      time: "2 hours ago",
      read: false,
    },
    {
      id: 2,
      type: "update",
      icon: "bicycle",
      iconColor: "#FFA500",
      title: "Out for Delivery",
      message: "Your package ORD123455 is out for delivery",
      time: "5 hours ago",
      read: false,
    },
    {
      id: 3,
      type: "promotion",
      icon: "pricetag",
      iconColor: "#2196F3",
      title: "Special Offer",
      message: "Get 20% off on your next delivery!",
      time: "1 day ago",
      read: true,
    },
    {
      id: 4,
      type: "message",
      icon: "chatbubble",
      iconColor: "#9C27B0",
      title: "New Message",
      message: "You have a new message from support",
      time: "2 days ago",
      read: true,
    },
    {
      id: 5,
      type: "update",
      icon: "cube",
      iconColor: "#FF5722",
      title: "Package Picked Up",
      message: "Your package ORD123454 has been picked up",
      time: "3 days ago",
      read: true,
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity>
          <Text style={styles.markAllText}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {notifications.map((notification) => (
            <TouchableOpacity
              key={notification.id}
              style={[
                styles.notificationCard,
                !notification.read && styles.notificationUnread,
              ]}
            >
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: `${notification.iconColor}15` },
                ]}
              >
                <Ionicons
                  name={notification.icon}
                  size={24}
                  color={notification.iconColor}
                />
              </View>
              <View style={styles.notificationContent}>
                <View style={styles.notificationHeader}>
                  <Text style={styles.notificationTitle}>{notification.title}</Text>
                  {!notification.read && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.notificationMessage}>{notification.message}</Text>
                <Text style={styles.notificationTime}>{notification.time}</Text>
              </View>
            </TouchableOpacity>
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
  markAllText: {
    fontSize: 14,
    color: "#373A5A",
    fontWeight: "600",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  notificationCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#f5f5f5",
  },
  notificationUnread: {
    backgroundColor: "#f9f9ff",
    borderColor: "#e8e8ff",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#373A5A",
    marginLeft: 8,
  },
  notificationMessage: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 12,
    color: "#999",
  },
});
