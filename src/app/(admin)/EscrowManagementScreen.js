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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const BASE_URL = "http://192.168.100.8:5000/api/admin";

export default function EscrowManagementScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    fetchTransactions();
  }, [page, statusFilter, paymentFilter]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const userId = await AsyncStorage.getItem("userId");

      if (!userId) {
        Alert.alert("Error", "Session expired. Please login again.");
        router.replace("/(admin)/AdminLoginScreen");
        return;
      }

      const response = await axios.get(`${BASE_URL}/booking-transactions`, {
        params: {
          userId,
          page,
          limit: 20,
          status: statusFilter,
          paymentStatus: paymentFilter,
        },
      });

      setTransactions(response.data.data.transactions);
      setPagination(response.data.data.pagination);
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

  const handleReleasePayment = async (bookingId) => {
    try {
      const userId = await AsyncStorage.getItem("userId");

      Alert.alert(
        "Release Payment",
        "Are you sure you want to release this payment to the traveler?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Release",
            onPress: async () => {
              try {
                await axios.patch(
                  `${BASE_URL}/booking-transactions/${bookingId}/release`,
                  { userId }
                );
                Alert.alert("Success", "Payment released successfully");
                fetchTransactions();
              } catch (error) {
                Alert.alert("Error", error.response?.data?.message || "Failed to release payment");
              }
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert("Error", "Session error");
    }
  };

  const handleRefundPayment = async (bookingId) => {
    try {
      const userId = await AsyncStorage.getItem("userId");

      Alert.prompt(
        "Refund Payment",
        "Please provide a reason for the refund:",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Refund",
            onPress: async (reason) => {
              if (!reason) {
                Alert.alert("Error", "Please provide a refund reason");
                return;
              }

              try {
                await axios.patch(
                  `${BASE_URL}/booking-transactions/${bookingId}/refund`,
                  { userId, reason }
                );
                Alert.alert("Success", "Payment refunded successfully");
                fetchTransactions();
              } catch (error) {
                Alert.alert("Error", error.response?.data?.message || "Failed to refund payment");
              }
            },
          },
        ],
        "plain-text"
      );
    } catch (error) {
      Alert.alert("Error", "Session error");
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchTransactions();
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case "paid":
        return "#4CAF50";
      case "pending":
        return "#FF9800";
      case "refunded":
        return "#F44336";
      case "released":
        return "#2196F3";
      default:
        return "#757575";
    }
  };

  const getPaymentStatusLabel = (status) => {
    return status?.toUpperCase() || "UNKNOWN";
  };

  const formatCurrency = (amount) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `$${(numAmount || 0).toFixed(2)}`;
  };

  if (loading && transactions.length === 0) {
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
        <Text style={styles.headerTitle}>Escrow Management</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Filters */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterButtons}
        >
          <Text style={styles.filterLabel}>Payment:</Text>
          <TouchableOpacity
            style={[styles.filterButton, paymentFilter === "" && styles.filterButtonActive]}
            onPress={() => {
              setPaymentFilter("");
              setPage(1);
            }}
          >
            <Text style={[styles.filterButtonText, paymentFilter === "" && styles.filterButtonTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {["pending", "paid", "released", "refunded"].map((status) => (
            <TouchableOpacity
              key={status}
              style={[styles.filterButton, paymentFilter === status && styles.filterButtonActive]}
              onPress={() => {
                setPaymentFilter(status);
                setPage(1);
              }}
            >
              <Text style={[styles.filterButtonText, paymentFilter === status && styles.filterButtonTextActive]}>
                {getPaymentStatusLabel(status)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats Summary */}
        {pagination && (
          <View style={styles.statsBar}>
            <Text style={styles.statsText}>
              Showing {transactions.length} of {pagination.total} transactions
            </Text>
          </View>
        )}

        {/* Transactions List */}
        <View style={styles.listContainer}>
          {transactions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="wallet-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No transactions found</Text>
            </View>
          ) : (
            transactions.map((transaction) => (
              <View key={transaction._id} style={styles.transactionCard}>
                <View style={styles.transactionHeader}>
                  <View style={styles.transactionInfo}>
                    <Text style={styles.transactionId}>#{transaction._id.slice(-8)}</Text>
                    <Text style={styles.packageName}>
                      {transaction.packageId?.packageName || "N/A"}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getPaymentStatusColor(transaction.paymentStatus) }]}>
                    <Text style={styles.statusText}>{getPaymentStatusLabel(transaction.paymentStatus)}</Text>
                  </View>
                </View>

                <View style={styles.transactionDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="person-outline" size={16} color="#666" />
                    <Text style={styles.detailLabel}>Sender:</Text>
                    <Text style={styles.detailValue}>{transaction.senderId?.name || "N/A"}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="person" size={16} color="#666" />
                    <Text style={styles.detailLabel}>Traveler:</Text>
                    <Text style={styles.detailValue}>{transaction.travelerId?.name || "N/A"}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="cash-outline" size={16} color="#666" />
                    <Text style={styles.detailLabel}>Amount:</Text>
                    <Text style={[styles.detailValue, styles.amountText]}>
                      {formatCurrency(transaction.paymentAmount)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="trending-down-outline" size={16} color="#666" />
                    <Text style={styles.detailLabel}>Commission (10%):</Text>
                    <Text style={[styles.detailValue, styles.commissionText]}>
                      {formatCurrency(transaction.commission)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="calendar-outline" size={16} color="#666" />
                    <Text style={styles.detailLabel}>Date:</Text>
                    <Text style={styles.detailValue}>
                      {new Date(transaction.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>

                {/* Actions */}
                {transaction.paymentStatus === "paid" && (
                  <View style={styles.actionsContainer}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.releaseButton]}
                      onPress={() => handleReleasePayment(transaction._id)}
                    >
                      <Ionicons name="checkmark-circle" size={20} color="#fff" />
                      <Text style={styles.actionButtonText}>Release Payment</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.refundButton]}
                      onPress={() => handleRefundPayment(transaction._id)}
                    >
                      <Ionicons name="arrow-undo" size={20} color="#fff" />
                      <Text style={styles.actionButtonText}>Refund</Text>
                    </TouchableOpacity>
                  </View>
                )}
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
  filterContainer: {
    backgroundColor: "#fff",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  filterButtons: {
    paddingLeft: 20,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#373A5A",
    alignSelf: "center",
    marginRight: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: "#F5F5F5",
  },
  filterButtonActive: {
    backgroundColor: "#373A5A",
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666",
  },
  filterButtonTextActive: {
    color: "#fff",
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
  transactionCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  transactionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionId: {
    fontSize: 14,
    fontWeight: "700",
    color: "#373A5A",
    marginBottom: 4,
  },
  packageName: {
    fontSize: 13,
    color: "#666",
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
  transactionDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 13,
    color: "#999",
    marginLeft: 8,
    marginRight: 6,
  },
  detailValue: {
    fontSize: 13,
    color: "#000",
    fontWeight: "500",
  },
  amountText: {
    color: "#4CAF50",
    fontWeight: "700",
    fontSize: 14,
  },
  commissionText: {
    color: "#F44336",
    fontWeight: "600",
  },
  actionsContainer: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F5F5F5",
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 8,
  },
  releaseButton: {
    backgroundColor: "#4CAF50",
  },
  refundButton: {
    backgroundColor: "#F44336",
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 6,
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
