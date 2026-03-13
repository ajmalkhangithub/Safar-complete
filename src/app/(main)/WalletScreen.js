import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  Linking,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api";
const WALLET_URL = `${BASE_URL}/wallet`;

export default function WalletScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [wallet, setWallet] = useState(null);
  const [stripeStatus, setStripeStatus] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [activeTab, setActiveTab] = useState("overview"); // overview, transactions, payouts
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState("");

  useEffect(() => {
    if (userId) {
      fetchWalletData();
      fetchStripeStatus();
      fetchTransactions();
      fetchPayouts();
    }
  }, [userId]);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${WALLET_URL}/${userId}`);
      setWallet(response.data.data);
    } catch (error) {
      console.error("Fetch wallet error:", error);
      Alert.alert("Error", "Failed to load wallet data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchStripeStatus = async () => {
    try {
      const response = await axios.get(`${WALLET_URL}/${userId}/stripe/status`);
      setStripeStatus(response.data.data);
    } catch (error) {
      console.error("Fetch Stripe status error:", error);
    }
  };

  const fetchTransactions = async () => {
    try {
      const response = await axios.get(`${WALLET_URL}/${userId}/transactions`);
      setTransactions(response.data.data || []);
    } catch (error) {
      console.error("Fetch transactions error:", error);
    }
  };

  const fetchPayouts = async () => {
    try {
      const response = await axios.get(`${WALLET_URL}/${userId}/payouts`);
      setPayouts(response.data.data || []);
    } catch (error) {
      console.error("Fetch payouts error:", error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchWalletData();
    fetchStripeStatus();
    fetchTransactions();
    fetchPayouts();
  };

  const handleConnectStripe = async () => {
    try {
      const response = await axios.post(
        `${WALLET_URL}/${userId}/stripe/connect`
      );
      const { onboardingLink } = response.data.data;

      // Open Stripe onboarding link
      const canOpen = await Linking.canOpenURL(onboardingLink);
      if (canOpen) {
        await Linking.openURL(onboardingLink);
        Alert.alert(
          "Stripe Onboarding",
          "Complete the Stripe account setup. You'll be redirected back to the app.",
          [
            {
              text: "OK",
              onPress: () => {
                // Refresh status after a delay
                setTimeout(() => {
                  fetchStripeStatus();
                }, 2000);
              },
            },
          ]
        );
      } else {
        Alert.alert("Error", "Cannot open Stripe onboarding link");
      }
    } catch (error) {
      console.error("Connect Stripe error:", error);
      Alert.alert("Error", "Failed to create Stripe account link");
    }
  };

  const handleRequestPayout = async () => {
    const amount = parseFloat(payoutAmount);
    if (!amount || amount <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    if (amount > (wallet?.availableBalance || 0)) {
      Alert.alert("Error", "Insufficient balance");
      return;
    }

    try {
      await axios.post(`${WALLET_URL}/${userId}/payout`, { amount });
      Alert.alert("Success", "Payout requested successfully!");
      setShowPayoutModal(false);
      setPayoutAmount("");
      fetchWalletData();
      fetchPayouts();
    } catch (error) {
      console.error("Request payout error:", error);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to request payout"
      );
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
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

  if (loading && !wallet) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Wallet</Text>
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
        <Text style={styles.headerTitle}>Wallet</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Stripe Account Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Account</Text>
          {!stripeStatus || !stripeStatus.accountId ? (
            <View style={styles.stripeCard}>
              <Ionicons name="card-outline" size={48} color="#635BFF" />
              <Text style={styles.stripeTitle}>Connect Stripe Account</Text>
              <Text style={styles.stripeDescription}>
                Link your Stripe account to receive payouts securely
              </Text>
              <TouchableOpacity
                style={styles.connectButton}
                onPress={handleConnectStripe}
              >
                <Ionicons name="link" size={20} color="#fff" />
                <Text style={styles.connectButtonText}>
                  Connect Stripe Account
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.stripeCard}>
              <View style={styles.stripeStatusRow}>
                <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                <Text style={styles.stripeStatusText}>
                  {stripeStatus.onboardingCompleted
                    ? "Account Connected"
                    : "Account Pending"}
                </Text>
              </View>
              <Text style={styles.stripeAccountId}>
                Account: {stripeStatus.accountId?.slice(0, 20)}...
              </Text>
              {!stripeStatus.onboardingCompleted && (
                <TouchableOpacity
                  style={styles.completeButton}
                  onPress={handleConnectStripe}
                >
                  <Text style={styles.completeButtonText}>
                    Complete Setup
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Balance Cards */}
        {wallet && (
          <View style={styles.balanceContainer}>
            <View style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <Text style={styles.balanceAmount}>
                ${wallet.availableBalance?.toFixed(2) || "0.00"}
              </Text>
              <Text style={styles.balanceSubtext}>Ready for payout</Text>
            </View>
            <View style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Pending</Text>
              <Text style={[styles.balanceAmount, { color: "#FFA500" }]}>
                ${wallet.pendingBalance?.toFixed(2) || "0.00"}
              </Text>
              <Text style={styles.balanceSubtext}>Awaiting payment</Text>
            </View>
          </View>
        )}

        {/* Summary Stats */}
        {wallet && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Summary</Text>
            <View style={styles.statsCard}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Total Earnings</Text>
                <Text style={styles.statValue}>
                  ${wallet.totalEarnings?.toFixed(2) || "0.00"}
                </Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Total Payouts</Text>
                <Text style={styles.statValue}>
                  ${wallet.totalPayouts?.toFixed(2) || "0.00"}
                </Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Platform Commission</Text>
                <Text style={[styles.statValue, { color: "#F44336" }]}>
                  ${wallet.totalCommissions?.toFixed(2) || "0.00"}
                </Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Commission Rate</Text>
                <Text style={styles.statValue}>
                  {((wallet.commissionRate || 0.1) * 100).toFixed(1)}%
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Request Payout Button */}
        {wallet &&
          wallet.availableBalance > 0 &&
          stripeStatus?.onboardingCompleted && (
            <View style={styles.section}>
              <TouchableOpacity
                style={styles.payoutButton}
                onPress={() => setShowPayoutModal(true)}
              >
                <Ionicons name="cash" size={24} color="#fff" />
                <Text style={styles.payoutButtonText}>Request Payout</Text>
              </TouchableOpacity>
            </View>
          )}

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "overview" && styles.tabActive]}
            onPress={() => setActiveTab("overview")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "overview" && styles.tabTextActive,
              ]}
            >
              Overview
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "transactions" && styles.tabActive]}
            onPress={() => setActiveTab("transactions")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "transactions" && styles.tabTextActive,
              ]}
            >
              Transactions
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "payouts" && styles.tabActive]}
            onPress={() => setActiveTab("payouts")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "payouts" && styles.tabTextActive,
              ]}
            >
              Payouts
            </Text>
          </TouchableOpacity>
        </View>

        {/* Transactions Tab */}
        {activeTab === "transactions" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Transaction History</Text>
            {transactions.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="receipt-outline" size={64} color="#ccc" />
                <Text style={styles.emptyStateText}>No transactions yet</Text>
              </View>
            ) : (
              transactions.map((transaction, index) => (
                <View key={transaction.id || index} style={styles.transactionCard}>
                  <View style={styles.transactionHeader}>
                    <View style={styles.transactionInfo}>
                      <Text style={styles.transactionDescription}>
                        {transaction.description}
                      </Text>
                      <Text style={styles.transactionDate}>
                        {formatDateTime(transaction.date)}
                      </Text>
                      <Text style={styles.transactionSender}>
                        From: {transaction.sender}
                      </Text>
                    </View>
                    <View style={styles.transactionAmounts}>
                      <Text style={styles.transactionGrossAmount}>
                        ${transaction.amount.toFixed(2)}
                      </Text>
                      <Text style={styles.transactionCommission}>
                        -${transaction.commission.toFixed(2)} commission
                      </Text>
                      <Text style={styles.transactionNetAmount}>
                        Net: ${transaction.netAmount.toFixed(2)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.transactionStatus}>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            transaction.status === "paid"
                              ? "#E8F5E9"
                              : "#FFF3E0",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color:
                              transaction.status === "paid"
                                ? "#4CAF50"
                                : "#FFA500",
                          },
                        ]}
                      >
                        {transaction.status}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Payouts Tab */}
        {activeTab === "payouts" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payout History</Text>
            {payouts.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="cash-outline" size={64} color="#ccc" />
                <Text style={styles.emptyStateText}>No payouts yet</Text>
              </View>
            ) : (
              payouts.map((payout, index) => (
                <View key={payout.id || index} style={styles.payoutCard}>
                  <View style={styles.payoutHeader}>
                    <View style={styles.payoutInfo}>
                      <Text style={styles.payoutDescription}>
                        {payout.description}
                      </Text>
                      <Text style={styles.payoutDate}>
                        {formatDateTime(payout.paidAt)}
                      </Text>
                      <Text style={styles.payoutId}>
                        ID: {payout.payoutId}
                      </Text>
                    </View>
                    <View style={styles.payoutAmounts}>
                      <Text style={styles.payoutNetAmount}>
                        ${payout.amount.toFixed(2)}
                      </Text>
                      <Text style={styles.payoutBreakdown}>
                        Gross: ${payout.grossAmount.toFixed(2)}
                      </Text>
                      <Text style={styles.payoutBreakdown}>
                        Commission: -${payout.commission.toFixed(2)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.payoutStatus}>
                    <View style={[styles.statusBadge, { backgroundColor: "#E8F5E9" }]}>
                      <Text style={[styles.statusText, { color: "#4CAF50" }]}>
                        {payout.status}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Payout Request Modal */}
      <Modal
        visible={showPayoutModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPayoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request Payout</Text>
              <TouchableOpacity onPress={() => setShowPayoutModal(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <View style={styles.payoutModalContent}>
              <Text style={styles.payoutModalLabel}>Available Balance</Text>
              <Text style={styles.payoutModalBalance}>
                ${wallet?.availableBalance?.toFixed(2) || "0.00"}
              </Text>
              <Text style={styles.payoutModalLabel}>Enter Amount</Text>
              <View style={styles.amountInputContainer}>
                <Text style={styles.currencySymbol}>$</Text>
                <TextInput
                  style={styles.amountInput}
                  placeholder="0.00"
                  value={payoutAmount}
                  onChangeText={setPayoutAmount}
                  keyboardType="decimal-pad"
                  placeholderTextColor="#999"
                />
              </View>
              <TouchableOpacity
                style={styles.requestPayoutButton}
                onPress={handleRequestPayout}
              >
                <Text style={styles.requestPayoutButtonText}>
                  Request Payout
                </Text>
              </TouchableOpacity>
              <Text style={styles.payoutNote}>
                Payouts typically arrive in 2-3 business days
              </Text>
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
  stripeCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  stripeTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    marginTop: 16,
    marginBottom: 8,
  },
  stripeDescription: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  connectButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#635BFF",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    gap: 8,
  },
  connectButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  stripeStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  stripeStatusText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#4CAF50",
  },
  stripeAccountId: {
    fontSize: 12,
    color: "#666",
    marginBottom: 16,
  },
  completeButton: {
    backgroundColor: "#635BFF",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  completeButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  balanceContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 12,
  },
  balanceCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  balanceLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: "700",
    color: "#4CAF50",
    marginBottom: 4,
  },
  balanceSubtext: {
    fontSize: 12,
    color: "#999",
  },
  statsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  statLabel: {
    fontSize: 14,
    color: "#666",
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  payoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4CAF50",
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  payoutButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },
  tabsContainer: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabActive: {
    borderBottomColor: "#373A5A",
  },
  tabText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  tabTextActive: {
    color: "#373A5A",
    fontWeight: "700",
  },
  transactionCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  transactionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  transactionSender: {
    fontSize: 12,
    color: "#666",
  },
  transactionAmounts: {
    alignItems: "flex-end",
  },
  transactionGrossAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 2,
  },
  transactionCommission: {
    fontSize: 12,
    color: "#F44336",
    marginBottom: 2,
  },
  transactionNetAmount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4CAF50",
  },
  transactionStatus: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  payoutCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  payoutHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  payoutInfo: {
    flex: 1,
  },
  payoutDescription: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  payoutDate: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  payoutId: {
    fontSize: 10,
    color: "#999",
    fontFamily: "monospace",
  },
  payoutAmounts: {
    alignItems: "flex-end",
  },
  payoutNetAmount: {
    fontSize: 20,
    fontWeight: "700",
    color: "#4CAF50",
    marginBottom: 4,
  },
  payoutBreakdown: {
    fontSize: 12,
    color: "#666",
  },
  payoutStatus: {
    flexDirection: "row",
    alignItems: "center",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
    textAlign: "center",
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
  payoutModalContent: {
    padding: 20,
  },
  payoutModalLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  payoutModalBalance: {
    fontSize: 32,
    fontWeight: "700",
    color: "#4CAF50",
    marginBottom: 24,
  },
  amountInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    marginBottom: 24,
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    paddingLeft: 16,
  },
  amountInput: {
    flex: 1,
    padding: 16,
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
  },
  requestPayoutButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 12,
  },
  requestPayoutButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  payoutNote: {
    fontSize: 12,
    color: "#999",
    textAlign: "center",
  },
});
