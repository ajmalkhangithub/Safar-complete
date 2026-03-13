import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function TransactionHistoryScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("all");

  const transactions = [
    {
      id: 1,
      type: "debit",
      title: "Package Delivery - ORD123456",
      date: "Dec 15, 2024",
      amount: -300,
      status: "completed",
      method: "Credit Card",
    },
    {
      id: 2,
      type: "credit",
      title: "Refund - ORD123454",
      date: "Dec 10, 2024",
      amount: +150,
      status: "completed",
      method: "Original Payment Method",
    },
    {
      id: 3,
      type: "debit",
      title: "Package Delivery - ORD123455",
      date: "Dec 5, 2024",
      amount: -250,
      status: "completed",
      method: "Cash on Delivery",
    },
    {
      id: 4,
      type: "debit",
      title: "Package Delivery - ORD123453",
      date: "Nov 28, 2024",
      amount: -200,
      status: "pending",
      method: "Digital Wallet",
    },
    {
      id: 5,
      type: "credit",
      title: "Wallet Top-up",
      date: "Nov 25, 2024",
      amount: +500,
      status: "completed",
      method: "Bank Transfer",
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transaction History</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available Balance</Text>
        <Text style={styles.balanceAmount}>PKR 1,250</Text>
      </View>

      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "all" && styles.tabActive]}
          onPress={() => setActiveTab("all")}
        >
          <Text style={[styles.tabText, activeTab === "all" && styles.tabTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "income" && styles.tabActive]}
          onPress={() => setActiveTab("income")}
        >
          <Text style={[styles.tabText, activeTab === "income" && styles.tabTextActive]}>
            Income
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "expense" && styles.tabActive]}
          onPress={() => setActiveTab("expense")}
        >
          <Text style={[styles.tabText, activeTab === "expense" && styles.tabTextActive]}>
            Expense
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.transactionsList} showsVerticalScrollIndicator={false}>
        {transactions.map((transaction) => (
          <TouchableOpacity key={transaction.id} style={styles.transactionCard}>
            <View
              style={[
                styles.transactionIcon,
                transaction.type === "credit"
                  ? styles.creditIcon
                  : styles.debitIcon,
              ]}
            >
              <Ionicons
                name={transaction.type === "credit" ? "arrow-down" : "arrow-up"}
                size={20}
                color={transaction.type === "credit" ? "#4CAF50" : "#F44336"}
              />
            </View>
            <View style={styles.transactionDetails}>
              <Text style={styles.transactionTitle}>{transaction.title}</Text>
              <Text style={styles.transactionDate}>{transaction.date}</Text>
              <Text style={styles.transactionMethod}>{transaction.method}</Text>
            </View>
            <View style={styles.transactionRight}>
              <Text
                style={[
                  styles.transactionAmount,
                  transaction.type === "credit"
                    ? styles.creditAmount
                    : styles.debitAmount,
                ]}
              >
                {transaction.amount > 0 ? "+" : ""}PKR {Math.abs(transaction.amount)}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  transaction.status === "completed"
                    ? styles.statusCompleted
                    : styles.statusPending,
                ]}
              >
                <Text style={styles.statusText}>
                  {transaction.status === "completed" ? "Completed" : "Pending"}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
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
  balanceCard: {
    backgroundColor: "#373A5A",
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
  },
  balanceLabel: {
    fontSize: 14,
    color: "#fff",
    opacity: 0.8,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: "700",
    color: "#fff",
    marginTop: 8,
  },
  tabsContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#373A5A",
  },
  tabText: {
    fontSize: 14,
    color: "#999",
    fontWeight: "500",
  },
  tabTextActive: {
    color: "#373A5A",
    fontWeight: "700",
  },
  transactionsList: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  transactionCard: {
    flexDirection: "row",
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  creditIcon: {
    backgroundColor: "#E8F5E9",
  },
  debitIcon: {
    backgroundColor: "#FFEBEE",
  },
  transactionDetails: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: "#999",
    marginBottom: 2,
  },
  transactionMethod: {
    fontSize: 12,
    color: "#666",
  },
  transactionRight: {
    alignItems: "flex-end",
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  creditAmount: {
    color: "#4CAF50",
  },
  debitAmount: {
    color: "#F44336",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusCompleted: {
    backgroundColor: "#E8F5E9",
  },
  statusPending: {
    backgroundColor: "#FFF3E0",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#666",
  },
});
