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

export default function TermsOfServiceScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms of Service</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <Text style={styles.lastUpdated}>Last updated: December 13, 2025</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
            <Text style={styles.sectionText}>
              By accessing and using SafarX, you accept and agree to be bound by the terms and
              provision of this agreement. If you do not agree to abide by the above, please do
              not use this service.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>2. Use License</Text>
            <Text style={styles.sectionText}>
              Permission is granted to temporarily download one copy of the materials on SafarX's
              application for personal, non-commercial transitory viewing only. This is the grant
              of a license, not a transfer of title.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3. Service Description</Text>
            <Text style={styles.sectionText}>
              SafarX provides a platform for connecting travelers with senders to facilitate
              package delivery. We act as an intermediary and are not responsible for the actual
              delivery or condition of packages.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>4. User Responsibilities</Text>
            <Text style={styles.sectionText}>
              Users are responsible for maintaining the confidentiality of their account and
              password. You agree to accept responsibility for all activities that occur under
              your account.
            </Text>
            <Text style={styles.bulletPoint}>• Provide accurate information</Text>
            <Text style={styles.bulletPoint}>• Comply with all applicable laws</Text>
            <Text style={styles.bulletPoint}>• Not transmit prohibited items</Text>
            <Text style={styles.bulletPoint}>• Respect other users</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>5. Payment Terms</Text>
            <Text style={styles.sectionText}>
              All payments are processed securely through our payment gateway partners. Fees are
              charged as displayed at the time of booking. Refunds are subject to our refund
              policy.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>6. Prohibited Items</Text>
            <Text style={styles.sectionText}>
              The following items are strictly prohibited from being sent through our platform:
            </Text>
            <Text style={styles.bulletPoint}>• Illegal substances and contraband</Text>
            <Text style={styles.bulletPoint}>• Weapons and explosives</Text>
            <Text style={styles.bulletPoint}>• Hazardous materials</Text>
            <Text style={styles.bulletPoint}>• Perishable goods</Text>
            <Text style={styles.bulletPoint}>• Live animals</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>7. Limitation of Liability</Text>
            <Text style={styles.sectionText}>
              SafarX shall not be liable for any damages arising out of the use or inability to
              use our service, including but not limited to loss or damage to packages.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>8. Modifications</Text>
            <Text style={styles.sectionText}>
              SafarX reserves the right to revise these terms of service at any time without
              notice. By using this application, you agree to be bound by the current version of
              these terms.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>9. Contact Information</Text>
            <Text style={styles.sectionText}>
              If you have any questions about these Terms of Service, please contact us at:
            </Text>
            <Text style={styles.contactText}>Email: support@safarx.com</Text>
            <Text style={styles.contactText}>Phone: +92 300 1234567</Text>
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  lastUpdated: {
    fontSize: 12,
    color: "#999",
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 22,
    marginBottom: 8,
  },
  bulletPoint: {
    fontSize: 14,
    color: "#666",
    lineHeight: 22,
    marginLeft: 16,
  },
  contactText: {
    fontSize: 14,
    color: "#373A5A",
    lineHeight: 22,
    fontWeight: "600",
  },
});
