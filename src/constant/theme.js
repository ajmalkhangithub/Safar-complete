// Theme constants for consistent styling across the app
export const colors = {
  // Primary colors
  primary: '#4B7BE5',
  primaryDark: '#1E3C72',
  primaryLight: '#6B9AFF',
  
  // Secondary colors
  secondary: '#373A5A',
  secondaryDark: '#2F3645',
  secondaryLight: '#5A5F73',
  
  // Status colors
  success: '#4CAF50',
  successLight: '#81C784',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',
  
  // Neutral colors
  background: '#F7F7F7',
  backgroundLight: '#FFFFFF',
  backgroundDark: '#E5E5E5',
  
  // Text colors
  textPrimary: '#000000',
  textSecondary: '#666666',
  textTertiary: '#999999',
  textLight: '#FFFFFF',
  
  // Border colors
  border: '#E2E5EA',
  borderLight: '#E5E5E5',
  borderDark: '#CCCCCC',
  
  // Card colors
  card: '#FFFFFF',
  cardShadow: 'rgba(0, 0, 0, 0.08)',
  
  // Gradient colors
  gradientStart: '#4B7BE5',
  gradientEnd: '#1E3C72',
};

export const typography = {
  // Font families
  regular: 'System',
  bold: 'System',
  light: 'System',
  
  // Font weights
  weight: {
    light: '300',
    regular: '400',
    medium: '500',
    semiBold: '600',
    bold: '700',
  },
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  round: 50,
};

export const shadows = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
};

export default {
  colors,
  typography,
  borderRadius,
  shadows,
};

