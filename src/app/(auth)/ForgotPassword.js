import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert } from "react-native";
import axios from "axios";
import { useRouter } from "expo-router";
import styles from "../../styles/loginStyles";

const BASE_URL = "http://192.168.100.8:5000/api/auth";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const router = useRouter();

  const handleForgotPassword = async () => {
    if (!email) {
      Alert.alert("Error", "Please enter your registered email");
      return;
    }

    try {
      const res = await axios.post(`${BASE_URL}/forgot-password`, {
        email,
      });

      Alert.alert("Success", res.data.message || "Reset link sent to your email!");
      router.back();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Failed to send reset link!");
    }
  };

  return (
    <View style={styles.container}>
      <View style={{ width: "100%", maxWidth: 480, paddingHorizontal: 24 }}>
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>Enter your registered email to receive a reset link.</Text>

        <View style={styles.inputContainer}>
          <TextInput
            placeholder="Email address"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <TouchableOpacity
          style={[styles.loginButton, { backgroundColor: "#28A745" }]}
          onPress={handleForgotPassword}
        >
          <Text style={styles.loginText}>Send Reset Link</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
          <Text style={{ textAlign: "center", color: "#555" }}>Back to login</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ForgotPassword;
