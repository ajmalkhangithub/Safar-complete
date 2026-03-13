import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const [settings, setSettings] = useState({
    orderUpdates: true,
    promotions: false,
    deliveryAlerts: true,
    messageNotifications: true,
    emailNotifications: false,
    pushNotifications: true,
  });

  const toggleSetting = (key) => {
    setSettings({ ...settings, [key]: !settings[key] });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notification Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>General</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="notifications-outline" size={24} color="#373A5A" />
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Order Updates</Text>
                <Text style={styles.settingSubtitle}>Get notified about your order status</Text>
              </View>
            </View>
            <Switch
              value={settings.orderUpdates}
              onValueChange={() => toggleSetting("orderUpdates")}
              trackColor={{ false: "#ddd", true: "#373A5A" }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="pricetag-outline" size={24} color="#373A5A" />
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Promotions</Text>
                <Text style={styles.settingSubtitle}>Receive offers and discounts</Text>
              </View>
            </View>
            <Switch
              value={settings.promotions}
              onValueChange={() => toggleSetting("promotions")}
              trackColor={{ false: "#ddd", true: "#373A5A" }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="bicycle-outline" size={24} color="#373A5A" />
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Delivery Alerts</Text>
                <Text style={styles.settingSubtitle}>Alerts when delivery is near</Text>
              </View>
            </View>
            <Switch
              value={settings.deliveryAlerts}
              onValueChange={() => toggleSetting("deliveryAlerts")}
              trackColor={{ false: "#ddd", true: "#373A5A" }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="chatbubble-outline" size={24} color="#373A5A" />
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Message Notifications</Text>
                <Text style={styles.settingSubtitle}>New message alerts</Text>
              </View>
            </View>
            <Switch
              value={settings.messageNotifications}
              onValueChange={() => toggleSetting("messageNotifications")}
              trackColor={{ false: "#ddd", true: "#373A5A" }}
              thumbColor="#fff"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Channels</Text>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="mail-outline" size={24} color="#373A5A" />
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Email Notifications</Text>
                <Text style={styles.settingSubtitle}>Receive notifications via email</Text>
              </View>
            </View>
            <Switch
              value={settings.emailNotifications}
              onValueChange={() => toggleSetting("emailNotifications")}
              trackColor={{ false: "#ddd", true: "#373A5A" }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <Ionicons name="phone-portrait-outline" size={24} color="#373A5A" />
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Push Notifications</Text>
                <Text style={styles.settingSubtitle}>Receive push notifications</Text>
              </View>
            </View>
            <Switch
              value={settings.pushNotifications}
              onValueChange={() => toggleSetting("pushNotifications")}
              trackColor={{ false: "#ddd", true: "#373A5A" }}
              thumbColor="#fff"
            />
          </View>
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
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingText: {
    marginLeft: 16,
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    color: "#000",
    fontWeight: "600",
  },
  settingSubtitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
});
