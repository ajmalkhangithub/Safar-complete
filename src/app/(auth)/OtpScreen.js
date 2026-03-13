import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import axios from "axios";
import flowStyles from "../../styles/flowStyles";

const OTP_LENGTH = 4;
const BASE_URL = "http://192.168.100.8:5000/api/auth";
const RESEND_DELAY = 30;

const OtpScreen = () => {
  const router = useRouter();
  const { email, userId } = useLocalSearchParams();
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const inputRefs = useRef(
    Array(OTP_LENGTH)
      .fill()
      .map(() => React.createRef())
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [resendTimer]);

  const handleChange = (text, index) => {
    const value = text.replace(/[^0-9]/g, "");
    const updated = [...otp];
    updated[index] = value.slice(-1);
    setOtp(updated);

    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.current?.focus();
    }
  };

  const handleBackspace = (key, index) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.current?.focus();
    }
  };

  const handleSubmit = async () => {
    const code = otp.join("");
    if (code.length !== OTP_LENGTH) {
      setError("Enter the 4-digit code.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const response = await axios.post(`${BASE_URL}/verify-otp`, {
        userId,
        email,
        otp: code,
      });

      const payload = response.data?.data;
      router.push({
        pathname: "/(main)/InboxScreen",
        params: {
          userId: payload?.userId || userId,
          email: payload?.email || email,
          token: payload?.verificationToken,
        },
      });
    } catch (err) {
      const message = err.response?.data?.message || "Failed to verify OTP.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setError("");
    try {
      await axios.post(`${BASE_URL}/resend-otp`, { userId, email });
      setResendTimer(RESEND_DELAY);
    } catch (err) {
      const message = err.response?.data?.message || "Unable to resend OTP.";
      setError(message);
    }
  };

  return (
    <SafeAreaView style={flowStyles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={flowStyles.container}>
          <View style={flowStyles.card}>
            <Image
              source={require("../../assets/safarx-logo.jpg")}
              style={flowStyles.logo}
            />
            <Text style={flowStyles.title}>Enter OTP</Text>
            <Text style={flowStyles.subtitle}>
              An OTP has been sent to {"\n"}
              <Text style={flowStyles.boldText}>{email || "your email"}</Text>
            </Text>

            <View style={flowStyles.otpRow}>
              {otp.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={inputRefs.current[index]}
                  style={flowStyles.otpInput}
                  keyboardType="number-pad"
                  maxLength={1}
                  value={digit}
                  onChangeText={(value) => handleChange(value, index)}
                  onKeyPress={({ nativeEvent }) =>
                    handleBackspace(nativeEvent.key, index)
                  }
                />
              ))}
            </View>

            <TouchableOpacity
              style={flowStyles.primaryButton}
              onPress={handleSubmit}
              disabled={submitting}
            >
              <Text style={flowStyles.buttonText}>
                {submitting ? "Submitting..." : "Submit"}
              </Text>
            </TouchableOpacity>

            <View style={flowStyles.resendRow}>
              <Text style={flowStyles.resendText}>Didn’t get code?</Text>
              <TouchableOpacity onPress={handleResend} disabled={resendTimer > 0}>
                <Text style={flowStyles.resendLink}>
                  {resendTimer > 0 ? `Request again in ${resendTimer}s` : "Request again"}
                </Text>
              </TouchableOpacity>
            </View>
            {!!error && (
              <Text style={{ color: "red", marginTop: 12, textAlign: "center" }}>{error}</Text>
            )}

            <Text style={flowStyles.helperText}>
              Need help? Visit our <Text style={flowStyles.linkText}>help center</Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default OtpScreen;

