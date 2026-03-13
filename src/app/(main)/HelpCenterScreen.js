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

export default function HelpCenterScreen() {
  const router = useRouter();

  const faqCategories = [
    {
      title: "Getting Started",
      icon: "rocket-outline",
      questions: [
        "How do I create an account?",
        "How do I book a delivery?",
        "How do I track my package?",
      ],
    },
    {
      title: "Payment & Billing",
      icon: "card-outline",
      questions: [
        "What payment methods are accepted?",
        "How do I get a refund?",
        "Where can I see my invoices?",
      ],
    },
    {
      title: "Delivery",
      icon: "bicycle-outline",
      questions: [
        "How long does delivery take?",
        "Can I change delivery address?",
        "What if my package is damaged?",
      ],
    },
    {
      title: "Account",
      icon: "person-outline",
      questions: [
        "How do I reset my password?",
        "How do I update my profile?",
        "How do I delete my account?",
      ],
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help Center</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.searchCard}>
          <Ionicons name="search-outline" size={20} color="#666" />
          <Text style={styles.searchPlaceholder}>Search for help...</Text>
        </View>

        <View style={styles.contactCard}>
          <Ionicons name="headset-outline" size={32} color="#373A5A" />
          <Text style={styles.contactTitle}>Need more help?</Text>
          <Text style={styles.contactSubtitle}>Our support team is here 24/7</Text>
          <TouchableOpacity
            style={styles.contactButton}
            onPress={() => router.push("/(main)/MessageScreen")}
          >
            <Text style={styles.contactButtonText}>Contact Support</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>

          {faqCategories.map((category, index) => (
            <View key={index} style={styles.categoryCard}>
              <View style={styles.categoryHeader}>
                <Ionicons name={category.icon} size={24} color="#373A5A" />
                <Text style={styles.categoryTitle}>{category.title}</Text>
              </View>
              {category.questions.map((question, qIndex) => (
                <TouchableOpacity key={qIndex} style={styles.questionItem}>
                  <Text style={styles.questionText}>{question}</Text>
                  <Ionicons name="chevron-forward" size={20} color="#999" />
                </TouchableOpacity>
              ))}
            </View>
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
  searchCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  searchPlaceholder: {
    fontSize: 14,
    color: "#666",
    marginLeft: 12,
  },
  contactCard: {
    backgroundColor: "#f0f0f5",
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
    marginTop: 12,
  },
  contactSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
    marginBottom: 16,
  },
  contactButton: {
    backgroundColor: "#373A5A",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  contactButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  content: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  categoryCard: {
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginLeft: 12,
  },
  questionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  questionText: {
    fontSize: 14,
    color: "#666",
    flex: 1,
  },
});
