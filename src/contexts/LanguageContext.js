import React, { createContext, useState, useEffect, useContext } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { translations } from "../utils/translations";

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      // First, try to get language from current user's data
      const userDataString = await AsyncStorage.getItem("userData");
      if (userDataString) {
        try {
          const userData = JSON.parse(userDataString);
          if (userData.language) {
            setLanguage(userData.language);
            setLoading(false);
            return;
          }
        } catch (e) {
          console.error("Error parsing userData:", e);
        }
      }
      
      // Fallback to global app language (for backward compatibility)
      const savedLanguage = await AsyncStorage.getItem("appLanguage");
      if (savedLanguage) {
        setLanguage(savedLanguage);
      } else {
        // Default to English
        setLanguage("en");
      }
    } catch (error) {
      console.error("Error loading language:", error);
      setLanguage("en");
    } finally {
      setLoading(false);
    }
  };

  const changeLanguage = async (langCode) => {
    try {
      // Update user's language preference in backend
      const userDataString = await AsyncStorage.getItem("userData");
      if (userDataString) {
        try {
          const userData = JSON.parse(userDataString);
          if (userData.userId) {
            // Import axios dynamically to avoid circular dependencies
            const axios = (await import("axios")).default;
            const BASE_URL = "http://192.168.100.8:5000/api";
            
            try {
              // Update language in backend
              await axios.put(`${BASE_URL}/profile/${userData.userId}`, {
                language: langCode,
              });
              
              // Update userData in AsyncStorage
              userData.language = langCode;
              await AsyncStorage.setItem("userData", JSON.stringify(userData));
            } catch (error) {
              console.error("Error updating language in backend:", error);
              // Still update locally even if backend fails
            }
          }
        } catch (e) {
          console.error("Error parsing userData:", e);
        }
      }
      
      // Also save globally for backward compatibility
      await AsyncStorage.setItem("appLanguage", langCode);
      setLanguage(langCode);
    } catch (error) {
      console.error("Error saving language:", error);
    }
  };

  const t = (key) => {
    return translations[language]?.[key] || translations["en"][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, t, loading }}>
      {children}
    </LanguageContext.Provider>
  );
};
