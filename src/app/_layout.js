import { Stack } from "expo-router";
import { useEffect } from "react";
import { LanguageProvider } from "../contexts/LanguageContext";

export default function RootLayout() {
  useEffect(() => {
    // Suppress non-critical keep-awake errors
    // This error is harmless and comes from expo-router's internal dependencies
    const originalError = console.error;
    const originalWarn = console.warn;
    
    console.error = (...args) => {
      try {
        const errorMessage = args[0]?.toString() || 
                            args[0]?.message || 
                            args[0]?.error?.message ||
                            JSON.stringify(args[0] || '');
        // Ignore keep-awake errors as they're non-critical
        if (errorMessage.includes('Unable to activate keep awake') || 
            errorMessage.includes('keep awake') ||
            errorMessage.includes('keep-awake') ||
            (args[0]?.message && args[0].message.includes('keep awake')) ||
            (args[0]?.error?.message && args[0].error.message.includes('keep awake'))) {
          return;
        }
        // Check if it's an Error object with the message
        if (args[0] instanceof Error && args[0].message.includes('keep awake')) {
          return;
        }
      } catch (e) {
        // If parsing fails, continue with original error
      }
      originalError.apply(console, args);
    };

    console.warn = (...args) => {
      const warnMessage = args[0]?.toString() || 
                         args[0]?.message || 
                         JSON.stringify(args[0] || '');
      // Ignore keep-awake warnings as they're non-critical
      if (warnMessage.includes('Unable to activate keep awake') || 
          warnMessage.includes('keep awake') ||
          warnMessage.includes('keep-awake')) {
        return;
      }
      originalWarn.apply(console, args);
    };

    // Handle unhandled promise rejections
    const handleRejection = (event) => {
      try {
        const errorMessage = event?.reason?.message || 
                            event?.reason?.toString() || 
                            event?.reason?.error?.message ||
                            String(event?.reason || '');
        if (errorMessage.includes('Unable to activate keep awake') || 
            errorMessage.includes('keep awake') ||
            errorMessage.includes('keep-awake') ||
            errorMessage.includes('CodedError') && errorMessage.includes('keep')) {
          event.preventDefault?.();
          event.stopPropagation?.();
          return false;
        }
      } catch (e) {
        // If we can't parse the error, let it through
      }
    };

    // Handle React Native error reporting
    try {
      const ReactNative = require('react-native');
      if (ReactNative && ReactNative.ErrorUtils && ReactNative.ErrorUtils.setGlobalHandler) {
        const originalHandler = ReactNative.ErrorUtils.getGlobalHandler();
        ReactNative.ErrorUtils.setGlobalHandler((error, isFatal) => {
          const errorMessage = error?.message || error?.toString() || '';
          if (errorMessage.includes('Unable to activate keep awake') || 
              errorMessage.includes('keep awake') ||
              errorMessage.includes('keep-awake')) {
            return; // Suppress the error
          }
          if (originalHandler) {
            originalHandler(error, isFatal);
          }
        });
      }
    } catch (e) {
      // ErrorUtils might not be available in all environments
      console.log('ErrorUtils not available');
    }

    // Add listeners for both web and React Native
    if (typeof global !== 'undefined' && global.addEventListener) {
      global.addEventListener('unhandledrejection', handleRejection);
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('unhandledrejection', handleRejection);
    }

    return () => {
      console.error = originalError;
      console.warn = originalWarn;
      if (typeof global !== 'undefined' && global.removeEventListener) {
        global.removeEventListener('unhandledrejection', handleRejection);
      }
      if (typeof window !== 'undefined' && window.removeEventListener) {
        window.removeEventListener('unhandledrejection', handleRejection);
      }
    };
  }, []);

  return (
    <LanguageProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(main)" />
        <Stack.Screen name="(admin)" />
      </Stack>
    </LanguageProvider>
  );
}

