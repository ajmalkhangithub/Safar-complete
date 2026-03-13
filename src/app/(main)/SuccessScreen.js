import React, { useEffect, useState } from "react";
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import flowStyles from "../../styles/flowStyles";

const SuccessScreen = () => {
  const router = useRouter();
  const [counter, setCounter] = useState(5);

  useEffect(() => {
    if (counter === 0) {
      router.replace("/");
      return;
    }
    const timer = setTimeout(() => setCounter((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [counter, router]);

  return (
    <SafeAreaView style={flowStyles.safeArea}>
      <ScrollView contentContainerStyle={flowStyles.container}>
        <View style={flowStyles.card}>
          <View style={flowStyles.topBar}>
            <TouchableOpacity style={flowStyles.iconButton} onPress={() => router.back()}>
              <Feather name="arrow-left" size={20} color="#1f2432" />
            </TouchableOpacity>
            <TouchableOpacity style={flowStyles.iconButton}>
              <Feather name="menu" size={20} color="#1f2432" />
            </TouchableOpacity>
          </View>

          <Image
            source={require("../../assets/safarx-logo.jpg")}
            style={flowStyles.logo}
          />

          <Text style={flowStyles.title}>Registration Successful!</Text>
          <View style={flowStyles.successIconRing}>
            <View style={flowStyles.successInner}>
              <Feather name="check" size={52} color="#36B37E" />
            </View>
          </View>

          <Text style={flowStyles.subtitle}>
            You will be redirected to the{"\n"}landing page in {counter} seconds...
          </Text>

          <TouchableOpacity onPress={() => router.replace("/")}>
            <Text style={flowStyles.linkText}>Click here</Text>
          </TouchableOpacity>

          <Text style={flowStyles.helperText}>
            Need help? Visit our <Text style={flowStyles.linkText}>help center</Text>
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SuccessScreen;

