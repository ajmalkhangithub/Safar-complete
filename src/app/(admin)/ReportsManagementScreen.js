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

export default function ReportsManagementScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    fetchReports();
  }, [page, statusFilter, typeFilter]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const userId = await AsyncStorage.getItem("userId");

      if (!userId) {
        Alert.alert("Error", "Session expired. Please login again.");
        router.replace("/(admin)/AdminLoginScreen");
        return;
      }

      const response = await axios.get(`${BASE_URL}/reports`, {
        params: {
          userId,
          page,
          limit: 20,
          status: statusFilter,
          disputeType: typeFilter,
        },
      });

      setReports(response.data.data.reports);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error("Fetch reports error:", error.response?.data || error.message);

      if (error.response?.status === 401 || error.response?.status === 403) {
        Alert.alert("Authentication Error", "Session expired. Please login again.", [
          { text: "OK", onPress: () => router.replace("/(admin)/AdminLoginScreen") },
        ]);
      } else {
        Alert.alert("Error", error.response?.data?.message || "Failed to load reports");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchReports();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "#FF9800";
      case "reviewing":
        return "#2196F3";
      case "resolved":
        return "#4CAF50";
      case "rejected":
        return "#F44336";
      default:
        return "#757575";
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "damage":
        return "#F44336";
      case "delay":
        return "#FF9800";
      case "lost":
        return "#9C27B0";
      case "wrong_delivery":
        return "#FF5722";
      case "payment_issue":
        return "#FFC107";
      default:
        return "#757575";
    }
  };

  const getLabel = (text) => {
    return text?.replace("_", " ").toUpperCase() || "N/A";
  };

  if (loading && reports.length === 0) {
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
        <Text style={styles.headerTitle}>Reports & Disputes</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Filter */}
      <View style={styles.filterContainer}>
        <Text style={styles.filterLabel}>Status:</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterButtons}
        >
          <TouchableOpacity
            style={[styles.filterButton, statusFilter === "" && styles.filterButtonActive]}
            onPress={() => {
              setStatusFilter("");
              setPage(1);
            }}
          >
            <Text style={[styles.filterButtonText, statusFilter === "" && styles.filterButtonTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {["pending", "reviewing", "resolved", "rejected"].map((status) => (
            <TouchableOpacity
              key={status}
              style={[styles.filterButton, statusFilter === status && styles.filterButtonActive]}
              onPress={() => {
                setStatusFilter(status);
                setPage(1);
              }}
            >
              <Text style={[styles.filterButtonText, statusFilter === status && styles.filterButtonTextActive]}>
                {getLabel(status)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.filterLabel}>Type:</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterButtons}
        >
          <TouchableOpacity
            style={[styles.filterButton, typeFilter === "" && styles.filterButtonActive]}
            onPress={() => {
              setTypeFilter("");
              setPage(1);
            }}
          >
            <Text style={[styles.filterButtonText, typeFilter === "" && styles.filterButtonTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {["damage", "delay", "lost", "wrong_delivery", "payment_issue", "other"].map((type) => (
            <TouchableOpacity
              key={type}
              style={[styles.filterButton, typeFilter === type && styles.filterButtonActive]}
              onPress={() => {
                setTypeFilter(type);
                setPage(1);
              }}
            >
              <Text style={[styles.filterButtonText, typeFilter === type && styles.filterButtonTextActive]}>
                {getLabel(type)}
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
              Showing {reports.length} of {pagination.total} reports
            </Text>
          </View>
        )}

        {/* Reports List */}
        <View style={styles.listContainer}>
          {reports.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="alert-circle-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No reports found</Text>
            </View>
          ) : (
            reports.map((report) => (
              <View key={report._id} style={styles.reportCard}>
                <View style={styles.reportHeader}>
                  <Text style={styles.reportTitle}>{report.title}</Text>
                  <View style={styles.badges}>
                    <View style={[styles.badge, { backgroundColor: getStatusColor(report.status) }]}>
                      <Text style={styles.badgeText}>{getLabel(report.status)}</Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.typeBadge, { backgroundColor: getTypeColor(report.disputeType) }]}>
                  <Ionicons name="alert" size={14} color="#fff" />
                  <Text style={styles.typeBadgeText}>{getLabel(report.disputeType)}</Text>
                </View>

                <Text style={styles.description} numberOfLines={3}>
                  {report.description}
                </Text>

                <View style={styles.reportInfo}>
                  <View style={styles.infoSection}>
                    <Text style={styles.infoLabel}>Reported By:</Text>
                    <View style={styles.userInfo}>
                      <Ionicons name="person" size={14} color="#666" />
                      <Text style={styles.userName}>{report.reportedBy?.name || "N/A"}</Text>
                    </View>
                    <Text style={styles.userEmail}>{report.reportedBy?.email || "N/A"}</Text>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.infoSection}>
                    <Text style={styles.infoLabel}>Reported Against:</Text>
                    <View style={styles.userInfo}>
                      <Ionicons name="person" size={14} color="#666" />
                      <Text style={styles.userName}>{report.reportedAgainst?.name || "N/A"}</Text>
                    </View>
                    <Text style={styles.userEmail}>{report.reportedAgainst?.email || "N/A"}</Text>
                  </View>
                </View>

                {report.packageId && (
                  <View style={styles.packageInfo}>
                    <Ionicons name="cube" size={14} color="#666" />
                    <Text style={styles.packageText}>
                      Package: {report.packageId.packageName} (#{report.packageId.trackingNumber})
                    </Text>
                  </View>
                )}

                {report.evidence && report.evidence.length > 0 && (
                  <View style={styles.evidenceContainer}>
                    <Ionicons name="document-attach" size={14} color="#666" />
                    <Text style={styles.evidenceText}>{report.evidence.length} evidence file(s)</Text>
                  </View>
                )}

                <View style={styles.reportFooter}>
                  <Text style={styles.dateText}>
                    Reported: {new Date(report.createdAt).toLocaleDateString()}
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
  filterContainer: {
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666",
    marginBottom: 8,
    marginTop: 8,
  },
  filterButtons: {
    marginBottom: 8,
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
  reportCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  reportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    flex: 1,
    marginRight: 12,
  },
  badges: {
    flexDirection: "row",
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 12,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 4,
  },
  description: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
    marginBottom: 16,
  },
  reportInfo: {
    flexDirection: "row",
    marginBottom: 12,
  },
  infoSection: {
    flex: 1,
  },
  divider: {
    width: 1,
    backgroundColor: "#E5E5E5",
    marginHorizontal: 12,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#999",
    marginBottom: 6,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  userName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#000",
    marginLeft: 4,
  },
  userEmail: {
    fontSize: 12,
    color: "#666",
    marginLeft: 18,
  },
  packageInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3E5F5",
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  packageText: {
    fontSize: 13,
    color: "#666",
    marginLeft: 8,
    flex: 1,
  },
  evidenceContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E3F2FD",
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  evidenceText: {
    fontSize: 13,
    color: "#666",
    marginLeft: 8,
  },
  reportFooter: {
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
