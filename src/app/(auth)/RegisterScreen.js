
import React, { useState } from "react";
import {View,Text,TextInput,TouchableOpacity,ScrollView,Image,Alert} from "react-native";
import CountryPicker from "react-native-country-picker-modal";
import Checkbox from "expo-checkbox";
import { Formik } from "formik";
import * as Yup from "yup";
import { useRouter } from "expo-router";

import styles from "../../styles/registerStyles";


import axios from 'axios';
const BASE_URL = "http://192.168.100.8:5000/api/auth";

//  Validation Schema
const RegisterSchema = Yup.object().shape({
name: Yup.string().required("Name is required"),
email: Yup.string().email("Invalid email").required("Email is required"),
phone: Yup.string()
.min(7, "Phone number too short")
.required("Phone number is required"),
password: Yup.string()
.min(6, "Minimum 6 characters required")
.required("Password is required"),
confirmPassword: Yup.string()
.oneOf([Yup.ref("password"), null], "Passwords must match")
.required("Confirm password is required"),
});

const RegisterScreen = () => {
const [countryCode, setCountryCode] = useState("PK");
const [callingCode, setCallingCode] = useState("92");
const [agree, setAgree] = useState(false);
const router = useRouter();
return (
<ScrollView contentContainerStyle={styles.container}>
<View style={styles.card}>
<Image
source={require("../../assets/safarx-logo.jpg")}
style={styles.logo}
/>
<Text style={styles.title}>Register</Text>
<Text style={styles.subtitle}>Enter your details to register</Text>

    <Formik
      initialValues={{
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
      }}
      validationSchema={RegisterSchema}
      onSubmit={async (values, { resetForm }) => {
            if (!agree) {
              Alert.alert("Error", "You must agree to the terms and conditions");
              return;
            }

            try {
              const response = await axios.post(`${BASE_URL}/register`, {
                name: values.name,
                email: values.email,
                phone: `${callingCode}${values.phone}`,
                password: values.password,
              });

              console.log("Server Response:", response.data);
              Alert.alert("Success", response.data.message || "Registration successful!");
              const payload = response.data?.data;
              resetForm();
              router.push({
                pathname: "/(auth)/OtpScreen",
                params: {
                  phone: payload?.phone || `${callingCode}${values.phone}`,
                  email: payload?.email || values.email,
                  userId: payload?.userId,
                },
              });
            } catch (error) {
              console.log("Error:", error.response?.data || error.message);
              Alert.alert("Error", error.response?.data?.message || "Something went wrong");
            }
          }}
    >
      {({
        handleChange,
        handleBlur,
        handleSubmit,
        values,
        errors,
        touched,
      }) => (
        <>
          {/* Name */}
          <TextInput
            style={styles.input}
            placeholder="Name"
            onChangeText={handleChange("name")}
            onBlur={handleBlur("name")}
            value={values.name}
          />
          {touched.name && errors.name && (
            <Text style={styles.errorText}>{errors.name}</Text>
          )}

          {/* Email */}
          <TextInput
            style={styles.input}
            placeholder="Email Address"
            keyboardType="email-address"
            onChangeText={handleChange("email")}
            onBlur={handleBlur("email")}
            value={values.email}
          />
          {touched.email && errors.email && (
            <Text style={styles.errorText}>{errors.email}</Text>
          )}

          {/* Phone */}
          <View style={styles.phoneContainer}>
            <CountryPicker
              countryCode={countryCode}
              withFlag
              withFilter
              withCallingCode
              withCallingCodeButton
              onSelect={(country) => {
                setCountryCode(country.cca2);
                setCallingCode(
                  country.callingCode
                    ? country.callingCode[0]
                    : country.callingCodes
                    ? country.callingCodes[0]
                    : ""
                );
              }}
            />
            <TextInput
              style={styles.phoneInput}
              placeholder="Mobile Number"
              keyboardType="phone-pad"
              onChangeText={handleChange("phone")}
              onBlur={handleBlur("phone")}
              value={values.phone}
            />
          </View>
          {touched.phone && errors.phone && (
            <Text style={styles.errorText}>{errors.phone}</Text>
          )}

          {/* Password */}
          <TextInput
            style={styles.input}
            placeholder="Password"
            secureTextEntry
            onChangeText={handleChange("password")}
            onBlur={handleBlur("password")}
            value={values.password}
          />
          {touched.password && errors.password && (
            <Text style={styles.errorText}>{errors.password}</Text>
          )}

          {/* Confirm Password */}
          <TextInput
            style={styles.input}
            placeholder="Confirm Password"
            secureTextEntry
            onChangeText={handleChange("confirmPassword")}
            onBlur={handleBlur("confirmPassword")}
            value={values.confirmPassword}
          />
          {touched.confirmPassword && errors.confirmPassword && (
            <Text style={styles.errorText}>{errors.confirmPassword}</Text>
          )}

          {/* Checkbox */}
          <View style={styles.checkboxContainer}>
            <Checkbox value={agree} onValueChange={setAgree} />
            <Text style={styles.checkboxText}>
              {" "}
              I agree with the terms and conditions
            </Text>
          </View>

          {/* Button */}
          <TouchableOpacity style={styles.button} onPress={handleSubmit}>
            <Text style={styles.buttonText}>Next</Text>
          </TouchableOpacity>

          {/* Footer */}
          <Text style={styles.footerText}>
            Need help? Visit our <Text style={styles.linkText}>help center</Text>
          </Text>
        </>
      )}
    </Formik>
  </View>
</ScrollView>


);
};

export default RegisterScreen;
