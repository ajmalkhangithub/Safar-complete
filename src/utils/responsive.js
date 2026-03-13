import { Dimensions, PixelRatio, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Base dimensions (iPhone X design)
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

// Scale factor
const scale = SCREEN_WIDTH / BASE_WIDTH;
const verticalScale = SCREEN_HEIGHT / BASE_HEIGHT;

// Responsive functions
export const normalize = (size) => {
  const newSize = size * scale;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

export const verticalNormalize = (size) => {
  const newSize = size * verticalScale;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

export const moderateScale = (size, factor = 0.5) => {
  const newSize = size + (scale - 1) * factor * size;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

export const moderateVerticalScale = (size, factor = 0.5) => {
  const newSize = size + (verticalScale - 1) * factor * size;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

// Screen dimensions
export const screenWidth = SCREEN_WIDTH;
export const screenHeight = SCREEN_HEIGHT;

// Responsive dimensions
export const getResponsiveWidth = (percentage) => {
  return (SCREEN_WIDTH * percentage) / 100;
};

export const getResponsiveHeight = (percentage) => {
  return (SCREEN_HEIGHT * percentage) / 100;
};

// Check device type
export const isSmallDevice = SCREEN_WIDTH < 375;
export const isMediumDevice = SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 414;
export const isLargeDevice = SCREEN_WIDTH >= 414;
export const isTablet = SCREEN_WIDTH >= 768;

// Platform specific
export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';

// Spacing system
export const spacing = {
  xs: normalize(4),
  sm: normalize(8),
  md: normalize(16),
  lg: normalize(24),
  xl: normalize(32),
  xxl: normalize(48),
};

// Font sizes
export const fontSizes = {
  xs: normalize(10),
  sm: normalize(12),
  md: normalize(14),
  lg: normalize(16),
  xl: normalize(18),
  xxl: normalize(20),
  xxxl: normalize(24),
  huge: normalize(30),
};

export default {
  normalize,
  verticalNormalize,
  moderateScale,
  moderateVerticalScale,
  screenWidth,
  screenHeight,
  getResponsiveWidth,
  getResponsiveHeight,
  isSmallDevice,
  isMediumDevice,
  isLargeDevice,
  isTablet,
  isIOS,
  isAndroid,
  spacing,
  fontSizes,
};

