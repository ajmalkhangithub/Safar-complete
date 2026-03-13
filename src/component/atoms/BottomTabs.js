import React from "react";
import { View } from "react-native";

export default function BottomTabs() {
  return (
    <View
      style={{
        position: "absolute",
        bottom: 40,
        width: "60%",
        height: 50,
        backgroundColor: "white",
        borderRadius: 15,
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        elevation: 5,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          backgroundColor: "#ddd",
          borderRadius: 8,
        }}
      />
      <View
        style={{
          width: 40,
          height: 40,
          backgroundColor: "#ddd",
          borderRadius: 8,
        }}
      />
      <View
        style={{
          width: 40,
          height: 40,
          backgroundColor: "#ddd",
          borderRadius: 8,
        }}
      />
    </View>
  );
}
