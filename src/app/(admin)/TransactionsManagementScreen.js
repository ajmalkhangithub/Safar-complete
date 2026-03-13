import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/admin";

export default function TransactionsManagementScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [wallets, setWallets] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    fetchTransactions();
  }, [page]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const userId = await AsyncStorage.getItem("userId");

      if (!userId) {
        Alert.alert("Error", "Session expired. Please login again.");
        router.replace("/(admin)/AdminLoginScreen");
        return;
      }

      const response = await axios.get(`${BASE_URL}/transactions`, {
        params: {
          userId,
          page,
          limit: 20,
        },
      });

      setWallets(response.data.data.wallets);
      setPagination(response.data.data.pagination);
      setSummary(response.data.data.summary);
    } catch (error) {
      console.error("Fetch transactions error:", error.response?.data || error.message);

      if (error.response?.status === 401 || error.response?.status === 403) {
        Alert.alert("Authentication Error", "Session expired. Please login again.", [
          { text: "OK", onPress: () => router.replace("/(admin)/AdminLoginScreen") },
        ]);
      } else {
        Alert.alert("Error", error.response?.data?.message || "Failed to load transactions");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchTransactions();
  };

  const formatCurrency = (amount) => {
    return `$${(amount || 0).toFixed(2)}`;
  };

  const getAccountStatusColor = (status) => {
    switch (status) {
      case "active":
        return "#4CAF50";
      case "pending":
        return "#FF9800";
      case "restricted":
        return "#F44336";
      case "rejected":
        return "#9E9E9E";
      default:
        return "#757575";
    }
  };

  if (loading && wallets.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transactions & Wallets</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Platform Summary */}
        {summary && (
          <View style={styles.summarySection}>
            <Text style={styles.sectionTitle}>Platform Overview</Text>
            <View style={styles.summaryGrid}>
              <View style={[styles.summaryCard, { backgroundColor: "#E3F2FD" }]}>
                <Ionicons name="wallet" size={28} color="#2196F3" />
                <Text style={styles.summaryValue}>
                  {formatCurrency(summary.totalAvailableBalance)}
                </Text>
                <Text style={styles.summaryLabel}>Available Balance</Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: "#FFF3E0" }]}>
                <Ionicons name="time" size={28} color="#FF9800" />
                <Text style={styles.summaryValue}>
                  {formatCurrency(summary.totalPendingBalance)}
                </Text>
                <Text style={styles.summaryLabel}>Pending Balance</Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: "#E8F5E9" }]}>
                <Ionicons name="trending-up" size={28} color="#4CAF50" />
                <Text style={styles.summaryValue}>
                  {formatCurrency(summary.totalEarnings)}
                </Text>
                <Text style={styles.summaryLabel}>Total Earnings</Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: "#F3E5F5" }]}>
                <Ionicons name="cash" size={28} color="#9C27B0" />
                <Text style={styles.summaryValue}>
                  {formatCurrency(summary.totalPayouts)}
                </Text>
                <Text style={styles.summaryLabel}>Total Payouts</Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: "#FCE4EC" }]}>
                <Ionicons name="stats-chart" size={28} color="#E91E63" />
                <Text style={styles.summaryValue}>
                  {formatCurrency(summary.totalCommissions)}
                </Text>
                <Text style={styles.summaryLabel}>Commission Revenue</Text>
              </View>
            </View>
          </View>
        )}

        {/* Stats Bar */}
        {pagination && (
          <View style={styles.statsBar}>
            <Text style={styles.statsText}>
              Showing {wallets.length} of {pagination.total} wallets
            </Text>
          </View>
        )}

        {/* Wallets List */}
        <View style={styles.listContainer}>
          {wallets.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="wallet-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No transactions found</Text>
            </View>
          ) : (
            wallets.map((wallet) => (
              <View key={wallet._id} style={styles.walletCard}>
                <View style={styles.walletHeader}>
                  <View style={styles.userSection}>
                    <Text style={styles.userName}>
                      {wallet.userId?.name || "Unknown User"}
                    </Text>
                    <Text style={styles.userEmail}>
                      {wallet.userId?.email || "N/A"}
                    </Text>
                    {wallet.userId?.phone && (
                      <Text style={styles.userPhone}>{wallet.userId.phone}</Text>
                    )}
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getAccountStatusColor(wallet.stripeAccountStatus) },
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {wallet.stripeAccountStatus?.toUpperCase() || "N/A"}
                    </Text>
                  </View>
                </View>

                {/* Balance Info */}
                <View style={styles.balanceSection}>
                  <View style={styles.balanceRow}>
                    <View style={styles.balanceItem}>
                      <Text style={styles.balanceLabel}>Available</Text>
                      <Text style={[styles.balanceValue, { color: "#4CAF50" }]}>
                        {formatCurrency(wallet.availableBalance)}
                      </Text>
                    </View>
                    <View style={styles.balanceItem}>
                      <Text style={styles.balanceLabel}>Pending</Text>
                      <Text style={[styles.balanceValue, { color: "#FF9800" }]}>
                        {formatCurrency(wallet.pendingBalance)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.balanceRow}>
                    <View style={styles.balanceItem}>
                      <Text style={styles.balanceLabel}>Total Earnings</Text>
                      <Text style={styles.balanceValue}>
                        {formatCurrency(wallet.totalEarnings)}
                      </Text>
                    </View>
                    <View style={styles.balanceItem}>
                      <Text style={styles.balanceLabel}>Total Payouts</Text>
                      <Text style={styles.balanceValue}>
                        {formatCurrency(wallet.totalPayouts)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Additional Info */}
                <View style={styles.additionalInfo}>
                  <View style={styles.infoRow}>
                    <Ionicons name="trending-up" size={16} color="#666" />
                    <Text style={styles.infoText}>
                      Commissions: {formatCurrency(wallet.totalCommissions)}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="calculator" size={16} color="#666" />
                    <Text style={styles.infoText}>
                      Commission Rate: {(wallet.commissionRate || 0)}%
                    </Text>
                  </View>
                  {wallet.stripeAccountId && (
                    <View style={styles.infoRow}>
                      <Ionicons name="card" size={16} color="#666" />
                      <Text style={styles.infoText} numberOfLines={1}>
                        Stripe: {wallet.stripeAccountId}
                      </Text>
                    </View>
                  )}
                  {wallet.stripeOnboardingCompleted && (
                    <View style={styles.infoRow}>
                      <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                      <Text style={[styles.infoText, { color: "#4CAF50" }]}>
                        Onboarding Completed
                      </Text>
                    </View>
                  )}
                </View>

                {/* Timestamps */}
                <View style={styles.footer}>
                  <Text style={styles.dateText}>
                    Created: {new Date(wallet.createdAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <View style={styles.pagination}>
            <TouchableOpacity
              style={[styles.paginationButton, page === 1 && styles.paginationButtonDisabled]}
              onPress={() => setPage(page - 1)}
              disabled={page === 1}
            >
              <Ionicons name="chevron-back" size={20} color={page === 1 ? "#CCC" : "#373A5A"} />
            </TouchableOpacity>
            <Text style={styles.paginationText}>
              Page {page} of {pagination.pages}
            </Text>
            <TouchableOpacity
              style={[
                styles.paginationButton,
                page === pagination.pages && styles.paginationButtonDisabled,
              ]}
              onPress={() => setPage(page + 1)}
              disabled={page === pagination.pages}
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={page === pagination.pages ? "#CCC" : "#373A5A"}
              />
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },
  summarySection: {
    backgroundColor: "#fff",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  summaryCard: {
    width: "48%",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: "center",
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 11,
    color: "#666",
    marginTop: 4,
    textAlign: "center",
  },
  statsBar: {
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  statsText: {
    fontSize: 13,
    color: "#666",
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    marginTop: 16,
  },
  walletCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  walletHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  userSection: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 13,
    color: "#999",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
  },
  balanceSection: {
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  balanceItem: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  balanceValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  additionalInfo: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: "#666",
    marginLeft: 8,
    flex: 1,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F5F5F5",
  },
  dateText: {
    fontSize: 12,
    color: "#999",
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },
  paginationButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#fff",
    marginHorizontal: 8,
  },
  paginationButtonDisabled: {
    backgroundColor: "#F5F5F5",
  },
  paginationText: {
    fontSize: 14,
    color: "#666",
    marginHorizontal: 16,
  },
});
