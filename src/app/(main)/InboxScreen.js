import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";
import flowStyles from "../../styles/flowStyles";

const BASE_URL = "http://192.168.100.8:5000/api/auth";

const InboxScreen = () => {
  const router = useRouter();
  const { userId, email, token } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPreview = async () => {
      try {
        const response = await axios.get(`${BASE_URL}/verification-email/${userId}`);
        setPreview(response.data?.data);
      } catch (err) {
        const message = err.response?.data?.message || "Failed to load inbox.";
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    if (userId) {
      fetchPreview();
    } else {
      setLoading(false);
      setError("Missing user reference.");
    }
  }, [userId]);

  const handleVerify = async () => {
    const linkToken = preview?.verificationLink?.split("/").pop();
    const payloadToken = token || linkToken;
    if (!payloadToken) {
      Alert.alert("Error", "Missing verification token");
      return;
    }
    try {
      await axios.post(`${BASE_URL}/verify-email`, { token: payloadToken });
      router.push("/(main)/SuccessScreen");
    } catch (err) {
      const message = err.response?.data?.message || "Verification failed.";
      Alert.alert("Error", message);
    }
  };

  return (
    <SafeAreaView style={flowStyles.safeArea}>
      <ScrollView contentContainerStyle={flowStyles.container}>
        <View style={flowStyles.cardLeft}>
          <Text style={flowStyles.title}>My Inbox</Text>

          {loading ? (
            <ActivityIndicator size="small" color="#2F3645" style={{ marginTop: 32 }} />
          ) : error ? (
            <Text style={{ color: "red", marginTop: 16 }}>{error}</Text>
          ) : (
            <>
              <View style={flowStyles.mailCard}>
                <View style={flowStyles.inboxHeader}>
                  <View style={flowStyles.avatar}>
                    <Text style={flowStyles.avatarText}>C</Text>
                  </View>
                  <View>
                    <Text style={flowStyles.inboxTitle}>{preview?.sender || "Coach Time"}</Text>
                    <Text style={flowStyles.mailMeta}>coach@coachTime.com</Text>
                  </View>
                </View>

                <Text style={flowStyles.mailBody}>
                  {(preview?.previewLines ?? []).map((line, idx) => (
                    <Text key={`line-${idx}`}>
                      {line}
                      {"\n"}
                    </Text>
                  ))}
                </Text>

                <Text style={flowStyles.mailMeta}>Click the link below to go back application</Text>
                <TouchableOpacity onPress={handleVerify} activeOpacity={0.8}>
                  <Text style={flowStyles.linkMono}>{preview?.verificationLink}</Text>
                </TouchableOpacity>
              </View>

              <View style={flowStyles.actionRow}>
                <TouchableOpacity style={flowStyles.ghostButton}>
                  <Text style={flowStyles.resendText}>Reply</Text>
                </TouchableOpacity>
                <TouchableOpacity style={flowStyles.ghostButton}>
                  <Text style={flowStyles.resendText}>Reply to all</Text>
                </TouchableOpacity>
                <TouchableOpacity style={flowStyles.ghostButton}>
                  <Text style={flowStyles.resendText}>Forward</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <Text style={[flowStyles.helperText, { width: "100%", textAlign: "left" }]}>
            Need help? Visit our <Text style={flowStyles.linkText}>help center</Text>
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default InboxScreen;

