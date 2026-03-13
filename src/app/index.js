import React, { useEffect, useRef } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  StatusBar, 
  Animated,
  Dimensions,
  Easing
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useLanguage } from "../contexts/LanguageContext";

const { width, height } = Dimensions.get("window");

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  // Animation values
  const logoScale = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(50)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleScale = useRef(new Animated.Value(0.8)).current;
  const titlePulse = useRef(new Animated.Value(1)).current;
  const subtitleTranslateY = useRef(new Animated.Value(30)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const button1TranslateY = useRef(new Animated.Value(100)).current;
  const button1Opacity = useRef(new Animated.Value(0)).current;
  const button2TranslateY = useRef(new Animated.Value(100)).current;
  const button2Opacity = useRef(new Animated.Value(0)).current;
  const logoPulse = useRef(new Animated.Value(1)).current;
  
  // Animated icons for emoji replacement
  const icon1TranslateY = useRef(new Animated.Value(0)).current;
  const icon1Scale = useRef(new Animated.Value(1)).current;
  const icon1Rotation = useRef(new Animated.Value(0)).current;
  
  const icon2TranslateY = useRef(new Animated.Value(0)).current;
  const icon2Scale = useRef(new Animated.Value(1)).current;
  const icon2Rotation = useRef(new Animated.Value(0)).current;
  
  const icon3TranslateY = useRef(new Animated.Value(0)).current;
  const icon3Scale = useRef(new Animated.Value(1)).current;
  const icon3Rotation = useRef(new Animated.Value(0)).current;
  
  // Floating particles - more sophisticated
  const particles = useRef(
    Array.from({ length: 8 }, () => {
      const startY = -50 - Math.random() * 100;
      return {
        translateY: new Animated.Value(startY),
        translateX: new Animated.Value(Math.random() * width),
        opacity: new Animated.Value(0.15 + Math.random() * 0.25),
        scale: new Animated.Value(0.8 + Math.random() * 0.4),
        rotation: new Animated.Value(Math.random() * 360),
      };
    })
  ).current;

  // Background circles for depth
  const backgroundCircles = useRef(
    Array.from({ length: 3 }, (_, i) => ({
      scale: new Animated.Value(0),
      opacity: new Animated.Value(0),
      translateX: new Animated.Value(i % 2 === 0 ? -100 : width + 100),
      translateY: new Animated.Value(height * (0.2 + i * 0.3)),
    }))
  ).current;

  useEffect(() => {

    // Logo animation - scale and fade in
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    // Logo pulse animation (continuous)
    Animated.loop(
      Animated.sequence([
        Animated.timing(logoPulse, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(logoPulse, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Title animation - slide up and fade in
    Animated.parallel([
      Animated.timing(titleTranslateY, {
        toValue: 0,
        duration: 800,
        delay: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 800,
        delay: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    // Subtitle animation - slide up and fade in
    Animated.parallel([
      Animated.timing(subtitleTranslateY, {
        toValue: 0,
        duration: 800,
        delay: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(subtitleOpacity, {
        toValue: 1,
        duration: 800,
        delay: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    // Button animations - slide up and fade in
    Animated.parallel([
      Animated.timing(button1TranslateY, {
        toValue: 0,
        duration: 600,
        delay: 700,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(button1Opacity, {
        toValue: 1,
        duration: 600,
        delay: 700,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(button2TranslateY, {
        toValue: 0,
        duration: 600,
        delay: 850,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(button2Opacity, {
        toValue: 1,
        duration: 600,
        delay: 850,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    // Floating particles animation - enhanced
    particles.forEach((particle, index) => {
      const createParticleAnimation = () => {
        particle.translateY.setValue(-50 - Math.random() * 100);
        particle.translateX.setValue(Math.random() * width);
        
        Animated.parallel([
          Animated.sequence([
            Animated.timing(particle.translateY, {
              toValue: height + 100,
              duration: 5000 + index * 800,
              easing: Easing.linear,
              useNativeDriver: true,
            }),
            Animated.timing(particle.translateY, {
              toValue: -50,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
          Animated.loop(
            Animated.sequence([
              Animated.timing(particle.rotation, {
                toValue: particle.rotation._value + 360,
                duration: 8000 + index * 1000,
                easing: Easing.linear,
                useNativeDriver: true,
              }),
            ])
          ),
        ]).start(() => createParticleAnimation());
      };
      
      createParticleAnimation();
    });

    // Background circles animation
    backgroundCircles.forEach((circle, index) => {
      Animated.parallel([
        Animated.spring(circle.scale, {
          toValue: 1,
          delay: index * 200,
          tension: 20,
          friction: 5,
          useNativeDriver: true,
        }),
        Animated.timing(circle.opacity, {
          toValue: 0.08,
          delay: index * 200,
          duration: 1000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
    });

    // Animated icons - floating and rotating
    const createIconAnimation = (translateY, scale, rotation, delay) => {
      // Floating animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(translateY, {
            toValue: -8,
            duration: 2000,
            delay: delay,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Scale pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.15,
            duration: 1500,
            delay: delay,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Rotation animation (for airplane)
      Animated.loop(
        Animated.timing(rotation, {
          toValue: 1,
          duration: 4000,
          delay: delay,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    };

    // Car icon - horizontal movement
    createIconAnimation(icon1TranslateY, icon1Scale, icon1Rotation, 0);
    Animated.loop(
      Animated.sequence([
        Animated.timing(icon1Rotation, {
          toValue: 0.1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(icon1Rotation, {
          toValue: -0.1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Airplane icon - rotation and floating
    createIconAnimation(icon2TranslateY, icon2Scale, icon2Rotation, 300);
    
    // Package icon - vertical bounce
    createIconAnimation(icon3TranslateY, icon3Scale, icon3Rotation, 600);
    Animated.loop(
      Animated.sequence([
        Animated.timing(icon3Rotation, {
          toValue: 0.05,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(icon3Rotation, {
          toValue: -0.05,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  // Button press animation
  const handlePressIn = (animatedValue) => {
    Animated.spring(animatedValue, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = (animatedValue) => {
    Animated.spring(animatedValue, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const button1Scale = useRef(new Animated.Value(1)).current;
  const button2Scale = useRef(new Animated.Value(1)).current;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient 
        colors={["#667EEA", "#764BA2", "#5A67D8", "#4C51BF"]} 
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Background decorative circles */}
        {backgroundCircles.map((circle, index) => (
          <Animated.View
            key={`circle-${index}`}
            style={[
              styles.backgroundCircle,
              {
                width: 200 + index * 100,
                height: 200 + index * 100,
                borderRadius: (200 + index * 100) / 2,
                transform: [
                  { translateX: circle.translateX },
                  { translateY: circle.translateY },
                  { scale: circle.scale },
                ],
                opacity: circle.opacity,
              },
            ]}
          />
        ))}

        {/* Floating particles - enhanced */}
        {particles.map((particle, index) => (
          <Animated.View
            key={index}
            style={[
              styles.particle,
              {
                transform: [
                  { translateY: particle.translateY },
                  { translateX: particle.translateX },
                  { scale: particle.scale },
                  { rotate: particle.rotation.interpolate({
                      inputRange: [0, 360],
                      outputRange: ['0deg', '360deg'],
                    })},
                ],
                opacity: particle.opacity,
              },
            ]}
          >
            <Ionicons 
              name={index % 3 === 0 ? "airplane" : index % 3 === 1 ? "location" : "car"} 
              size={18 + index % 3 * 4} 
              color="rgba(255,255,255,0.4)" 
            />
          </Animated.View>
        ))}

        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          {/* Logo with animation - modern design */}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                transform: [
                  { scale: Animated.multiply(logoScale, logoPulse) }
                ],
                opacity: logoOpacity,
              },
            ]}
          >
            <View style={styles.logoWrapper}>
              {/* Glass morphism effect */}
              <View style={styles.logoBlur}>
                <View style={styles.logoInner}>
                  <Image
                    source={require("../assets/safarx-logo.jpg")}
                    style={styles.logo}
                  />
                </View>
              </View>
              {/* Glow effect */}
              <Animated.View 
                style={[
                  styles.logoGlow,
                  {
                    transform: [{ scale: logoPulse }],
                  }
                ]} 
              />
              {/* Outer ring */}
              <Animated.View 
                style={[
                  styles.logoRing,
                  {
                    transform: [{ scale: logoPulse }],
                  }
                ]} 
              />
            </View>
          </Animated.View>

          {/* Title with animation - enhanced typography */}
          <Animated.View
            style={[
              styles.titleContainer,
              {
                transform: [
                  { translateY: titleTranslateY },
                  { scale: Animated.multiply(titleScale, titlePulse) },
                ],
                opacity: titleOpacity,
              },
            ]}
          >
            <Animated.Text 
              style={[
                styles.title,
                {
                  transform: [{ scale: titlePulse }],
                },
              ]}
            >
              {t("welcome")}
            </Animated.Text>
            <Animated.View 
              style={[
                styles.titleUnderline,
                {
                  transform: [{ scaleX: titlePulse }],
                },
              ]} 
            />
          </Animated.View>

          {/* Subtitle with animation - enhanced */}
          <Animated.View
            style={[
              styles.subtitleContainer,
              {
                transform: [{ translateY: subtitleTranslateY }],
                opacity: subtitleOpacity,
                marginBottom: 50,
              },
            ]}
          >
            <Text style={styles.subtitle}>
              Your travel partner made simple
            </Text>
            <View style={styles.iconContainer}>
              {/* Animated Car Icon */}
              <Animated.View
                style={[
                  styles.animatedIconWrapper,
                  {
                    transform: [
                      { translateY: icon1TranslateY },
                      { scale: icon1Scale },
                      { 
                        rotate: icon1Rotation.interpolate({
                          inputRange: [-0.1, 0.1],
                          outputRange: ['-5deg', '5deg'],
                        })
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.iconBackground}>
                  <Ionicons name="car" size={28} color="#fff" />
                </View>
              </Animated.View>

              {/* Animated Airplane Icon */}
              <Animated.View
                style={[
                  styles.animatedIconWrapper,
                  {
                    transform: [
                      { translateY: icon2TranslateY },
                      { scale: icon2Scale },
                      { 
                        rotate: icon2Rotation.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0deg', '360deg'],
                        })
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.iconBackground}>
                  <Ionicons name="airplane" size={28} color="#fff" />
                </View>
              </Animated.View>

              {/* Animated Package Icon */}
              <Animated.View
                style={[
                  styles.animatedIconWrapper,
                  {
                    transform: [
                      { translateY: icon3TranslateY },
                      { scale: icon3Scale },
                      { 
                        rotate: icon3Rotation.interpolate({
                          inputRange: [-0.05, 0.05],
                          outputRange: ['-3deg', '3deg'],
                        })
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.iconBackground}>
                  <Ionicons name="cube" size={28} color="#fff" />
                </View>
              </Animated.View>
            </View>
          </Animated.View>

          {/* Buttons with animation */}
          <View style={styles.buttonContainer}>
            <Animated.View
              style={{
                transform: [
                  { translateY: button1TranslateY },
                  { scale: button1Scale },
                ],
                opacity: button1Opacity,
              }}
            >
              <TouchableOpacity
                style={styles.primaryButton}
                onPressIn={() => handlePressIn(button1Scale)}
                onPressOut={() => handlePressOut(button1Scale)}
                activeOpacity={0.9}
                onPress={() => {
                  router.push("/(auth)/LoginScreen");
                }}
              >
                <LinearGradient
                  colors={["#FFFFFF", "#F7FAFC", "#EDF2F7"]}
                  style={styles.buttonGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.primaryText}>{t("login")}</Text>
                  <View style={styles.buttonIconContainer}>
                    <Ionicons name="arrow-forward" size={22} color="#667EEA" />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <Animated.View
              style={{
                transform: [
                  { translateY: button2TranslateY },
                  { scale: button2Scale },
                ],
                opacity: button2Opacity,
              }}
            >
              <TouchableOpacity
                style={styles.secondaryButton}
                onPressIn={() => handlePressIn(button2Scale)}
                onPressOut={() => handlePressOut(button2Scale)}
                activeOpacity={0.9}
                onPress={() => {
                  router.push("/(auth)/RegisterScreen");
                }}
              >
                <View style={styles.secondaryButtonBlur}>
                  <Text style={styles.secondaryText}>{t("register")}</Text>
                  <View style={styles.buttonIconContainer}>
                    <Ionicons name="person-add" size={22} color="#fff" />
                  </View>
                </View>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    position: "relative",
  },
  safeArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  backgroundCircle: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  particle: {
    position: "absolute",
  },
  logoContainer: {
    marginBottom: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  logoWrapper: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  logoBlur: {
    width: 160,
    height: 160,
    borderRadius: 80,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  logoInner: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  logo: {
    width: 120,
    height: 120,
    resizeMode: "contain",
  },
  logoGlow: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    shadowColor: "#fff",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 15,
    zIndex: 1,
  },
  logoRing: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.2)",
    zIndex: 0,
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 38,
    fontWeight: "900",
    color: "#fff",
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.4)",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 6,
    letterSpacing: 1,
    marginBottom: 8,
  },
  titleUnderline: {
    width: 60,
    height: 4,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
    borderRadius: 2,
    marginTop: 4,
  },
  subtitleContainer: {
    alignItems: "center",
  },
  subtitle: {
    fontSize: 18,
    color: "#F0F0F0",
    textAlign: "center",
    lineHeight: 26,
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
    fontWeight: "500",
    letterSpacing: 0.3,
    marginBottom: 16,
  },
  iconContainer: {
    flexDirection: "row",
    gap: 20,
    marginTop: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  animatedIconWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  iconBackground: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#fff",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonContainer: {
    width: "100%",
    alignItems: "center",
    gap: 18,
    marginTop: 30,
  },
  primaryButton: {
    width: "100%",
    maxWidth: 340,
    minHeight: 56,
    borderRadius: 35,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 12,
  },
  buttonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 40,
    gap: 10,
    minHeight: 56,
  },
  primaryText: {
    color: "#667EEA",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.5,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  buttonIconContainer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(102, 126, 234, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  secondaryButton: {
    width: "100%",
    maxWidth: 340,
    minHeight: 56,
    borderRadius: 35,
    overflow: "hidden",
    borderWidth: 2.5,
    borderColor: "rgba(255, 255, 255, 0.4)",
    shadowColor: "#fff",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  secondaryButtonBlur: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 40,
    gap: 10,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    minHeight: 56,
  },
  secondaryText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.5,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
});
