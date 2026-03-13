import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, Alert, ActivityIndicator, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import * as Facebook from 'expo-auth-session/providers/facebook';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from "axios";
import { useRouter, Link } from "expo-router";
import styles from '../../styles/loginStyles';

WebBrowser.maybeCompleteAuthSession();

const BASE_URL = "http://192.168.100.8:5000/api";
const AUTH_URL = `${BASE_URL}/auth`;
const ROLE_URL = `${BASE_URL}/role`; 
const LoginScreen = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Google OAuth configuration - conditionally initialize based on platform and available config
  const hasGoogleConfig = Platform.OS === 'ios' 
    ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID 
    : process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  
  // Build Google Auth config with required platform-specific client IDs
  // iOS requires iosClientId, Android requires androidClientId
  const googleAuthConfig = {
    expoClientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || 'placeholder',
    // Always provide iosClientId (required on iOS, optional on other platforms)
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || 'placeholder',
    // Always provide androidClientId (required on Android, optional on other platforms)
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || 'placeholder',
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || 'placeholder',
  };

  const [googleRequest, googleResponse, googlePromptAsync] = Google.useAuthRequest(googleAuthConfig);

  // Facebook OAuth configuration
  const [facebookRequest, facebookResponse, facebookPromptAsync] = Facebook.useAuthRequest({
    clientId: process.env.EXPO_PUBLIC_FACEBOOK_APP_ID || 'placeholder',
  });

 const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert("Error", "Please enter both email and password");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${AUTH_URL}/login`, {
        email: username,
        password,
      });

      console.log("Login Response:", response.data);
      const userData = response.data?.data || response.data?.user;
      const { userId, profileComplete, role } = userData;

      // Store user data in AsyncStorage (including language preference)
      await AsyncStorage.setItem('userData', JSON.stringify(userData));
      // Also store userId separately for easy access
      await AsyncStorage.setItem('userId', userId);
      
      console.log("LoginScreen - Stored userId:", userId);
      console.log("LoginScreen - User KYC Status:", userData.kycStatus);
      
      // Also update app language if user has a language preference
      if (userData.language) {
        await AsyncStorage.setItem('appLanguage', userData.language);
      }

      // Always show role selection screen after login
      router.replace({
        pathname: "/(main)/RoleSelectScreen",
        params: { userId },
      });
    } catch (error) {
      console.error("Login Error:", error.response?.data || error.message);
      Alert.alert("Error", error.response?.data?.message || "Login failed!");
    } finally {
      setLoading(false);
    }
  };
  return (
    <View style={styles.container}>
      
      <Image
        source={require('../../assets/safarx-logo.jpg')} 
        style={styles.logo}
      />

     
      <Text style={styles.title}>Login</Text>
      <Text style={styles.subtitle}>Enter your username and password to login</Text>

      {/* <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Username"
          value={username}
          onChangeText={setUsername}
        />
        <Text style={styles.forgotText}>Forgot Username?</Text>
      </View>

     
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Text style={styles.forgotText}>Forgot Password?</Text>
      </View> */}
<View style={styles.inputContainer}>
  <TextInput
    style={styles.input}
    placeholder="Username"
    value={username}
    onChangeText={setUsername}
  />

  <TouchableOpacity onPress={() => router.push("/(auth)/ForgotUsername")}>
    <Text style={styles.forgotText}>Forgot Username?</Text>
  </TouchableOpacity>
</View>

<View style={styles.inputContainer}>
  <TextInput
    style={styles.input}
    placeholder="Password"
    secureTextEntry
    value={password}
    onChangeText={setPassword}
  />

  <TouchableOpacity onPress={() => router.push("/(auth)/ForgotPassword")}>
    <Text style={styles.forgotText}>Forgot Password?</Text>
  </TouchableOpacity>
</View>

      
      <TouchableOpacity 
        style={[styles.loginButton, loading && styles.loginButtonDisabled]} 
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.loginText}>Login</Text>
        )}
      </TouchableOpacity>

     
      <Text style={styles.orText}>Or login in with</Text>

      
      <View style={styles.socialContainer}>
        <TouchableOpacity 
          style={[styles.googleButton, { opacity: hasGoogleConfig ? 1 : 0.5 }]}
          disabled={!hasGoogleConfig}
          onPress={() => {
            if (!hasGoogleConfig) {
              Alert.alert("Google Auth", "Google authentication is not configured yet.");
            }
          }}
        >
          <Ionicons name="logo-google" size={18} color="#4285F4" style={{ marginRight: 8 }} />
          <Text style={styles.socialText}>Google</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.facebookButton}
          onPress={() => {
            Alert.alert("Facebook Auth", "Facebook authentication is not configured yet.");
          }}
        >
          <Ionicons name="logo-facebook" size={18} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.facebookText}>Facebook</Text>
        </TouchableOpacity>
      </View>

      {/* Register Link */}
      <Text style={styles.registerText}>
        Don’t have an account?{' '}
        <Link href="/(auth)/RegisterScreen" asChild>
          <Text style={styles.registerLink}>Register</Text>
        </Link>
      </Text>

      {/* Help Center */}
      <Text style={styles.helpText}>
        Need help? Visit our <Text style={styles.helpLink}>help center</Text>
      </Text>

      {/* Admin Access Button */}
      <TouchableOpacity 
        style={styles.adminAccessButton}
        onPress={() => router.push("/(admin)/AdminLoginScreen")}
      >
        <Ionicons name="shield-checkmark-outline" size={16} color="#666" />
        <Text style={styles.adminAccessText}>Admin Access</Text>
      </TouchableOpacity>
    </View>
  );
};

export default LoginScreen;


