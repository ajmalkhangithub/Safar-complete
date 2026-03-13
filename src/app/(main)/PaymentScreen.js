import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";
import { useLanguage } from "../../contexts/LanguageContext";

const BASE_URL = "http://192.168.100.8:5000/api";
const BOOKINGS_URL = `${BASE_URL}/bookings`;

export default function PaymentScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { userId, bookingId, amount } = useLocalSearchParams();

  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("card");

  const handlePayment = async () => {
    if (!bookingId) {
      Alert.alert(t("error"), "Booking ID is required");
      return;
    }

    setProcessing(true);
    try {
      // TODO: Integrate with Stripe Checkout
      // For now, simulate payment processing
      // In production, you would:
      // 1. Create a Stripe Payment Intent on your backend
      // 2. Use Stripe SDK to handle payment
      // 3. Confirm payment and update booking status

      // Simulate payment processing
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Update payment status in backend
      // In production, this would typically be done via webhook from Stripe
      // For now, we'll update it directly after successful payment
      const response = await axios.patch(
        `${BOOKINGS_URL}/${bookingId}/payment-status`,
        {
          paymentStatus: "paid",
          stripePaymentIntentId: "pi_mock_" + Date.now(), // Mock payment intent ID
        }
      );

      Alert.alert("Success", "Payment processed successfully!", [
        {
          text: "OK",
          onPress: () => {
            router.replace({
              pathname: "/(main)/BookingStatusScreen",
              params: { userId },
            });
          },
        },
      ]);
    } catch (error) {
      console.error("Payment error:", error);
      Alert.alert(t("error"), t("paymentFailed"));
    } finally {
      setProcessing(false);
    }
  };

  const formatAmount = (amt) => {
    const numAmount = parseFloat(amt || 0);
    return numAmount.toFixed(2);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Payment Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("paymentSummary")}</Text>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t("packageDeliveryFee")}</Text>
              <Text style={styles.summaryValue}>${formatAmount(amount)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Service Fee</Text>
              <Text style={styles.summaryValue}>$0.00</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, styles.totalLabel]}>
                {t("totalAmount")}
              </Text>
              <Text style={[styles.summaryValue, styles.totalValue]}>
                ${formatAmount(amount)}
              </Text>
            </View>
          </View>
        </View>

        {/* Escrow Information */}
        <View style={styles.section}>
          <View style={styles.infoCard}>
            <Ionicons name="shield-checkmark" size={24} color="#4CAF50" />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>{t("secureEscrowPayment")}</Text>
              <Text style={styles.infoText}>
                {t("escrowDescription")}
              </Text>
            </View>
          </View>
        </View>

        {/* Payment Method Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("paymentMethod")}</Text>
          <TouchableOpacity
            style={[
              styles.paymentMethodCard,
              paymentMethod === "card" && styles.paymentMethodCardActive,
            ]}
            onPress={() => setPaymentMethod("card")}
          >
            <View style={styles.paymentMethodRow}>
              <Ionicons
                name="card"
                size={24}
                color={paymentMethod === "card" ? "#373A5A" : "#999"}
              />
              <View style={styles.paymentMethodContent}>
                <Text
                  style={[
                    styles.paymentMethodTitle,
                    paymentMethod === "card" && styles.paymentMethodTitleActive,
                  ]}
                >
                  Credit/Debit Card
                </Text>
                <Text style={styles.paymentMethodSubtitle}>
                  {t("securePaymentViaStripe")}
                </Text>
              </View>
              {paymentMethod === "card" && (
                <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              )}
            </View>
          </TouchableOpacity>

          {/* Stripe Checkout Integration Placeholder */}
          {paymentMethod === "card" && (
            <View style={styles.stripeInfo}>
              <Text style={styles.stripeInfoText}>
                🔒 Powered by Stripe Checkout
              </Text>
              <Text style={styles.stripeInfoSubtext}>
                {t("stripeDescription")}
              </Text>
            </View>
          )}
        </View>

        {/* Terms and Conditions */}
        <View style={styles.section}>
          <View style={styles.termsCard}>
            <Ionicons name="document-text" size={20} color="#666" />
            <Text style={styles.termsText}>
              By proceeding, you agree to our Terms of Service and Privacy
              Policy. Payment will be held in escrow until delivery is
              confirmed.
            </Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer Payment Button */}
      <View style={styles.footer}>
        <View style={styles.totalFooter}>
          <Text style={styles.totalFooterLabel}>{t("totalToPay")}</Text>
          <Text style={styles.totalFooterAmount}>${formatAmount(amount)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.payButton, processing && styles.payButtonDisabled]}
          onPress={handlePayment}
          disabled={processing}
        >
          {processing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="lock-closed" size={20} color="#fff" />
              <Text style={styles.payButtonText}>Pay Securely</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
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
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: "#666",
  },
  summaryValue: {
    fontSize: 14,
    color: "#000",
    fontWeight: "500",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  totalValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#4CAF50",
  },
  divider: {
    height: 1,
    backgroundColor: "#e0e0e0",
    marginVertical: 4,
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: "#E8F5E9",
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  paymentMethodCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: "#e0e0e0",
    marginBottom: 12,
  },
  paymentMethodCardActive: {
    borderColor: "#373A5A",
    backgroundColor: "#f0f0f5",
  },
  paymentMethodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  paymentMethodContent: {
    flex: 1,
  },
  paymentMethodTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#999",
  },
  paymentMethodTitleActive: {
    color: "#000",
  },
  paymentMethodSubtitle: {
    fontSize: 12,
    color: "#999",
    marginTop: 2,
  },
  stripeInfo: {
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  stripeInfoText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#373A5A",
    marginBottom: 4,
  },
  stripeInfoSubtext: {
    fontSize: 12,
    color: "#666",
  },
  termsCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: "#666",
    lineHeight: 18,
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
    borderTopColor: "#e0e0e0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  totalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  totalFooterLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  totalFooterAmount: {
    fontSize: 20,
    fontWeight: "700",
    color: "#4CAF50",
  },
  payButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    gap: 8,
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
});
