import { StyleSheet, Dimensions } from 'react-native';
import { normalize, moderateScale, screenWidth, screenHeight } from './responsive';
import theme from '../constant/theme';

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get('window');

export const createResponsiveStyles = (stylesObject) => {
  // Convert all numeric values to responsive values
  const processValue = (value, isFont = false) => {
    if (typeof value === 'number') {
      return isFont ? normalize(value) : moderateScale(value);
    }
    if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value)) {
        return value.map(item => processValue(item, isFont));
      }
      const processed = {};
      for (const key in value) {
        if (key === 'width' || key === 'height' || key === 'fontSize') {
          processed[key] = processValue(value[key], key === 'fontSize');
        } else {
          processed[key] = processValue(value[key], isFont);
        }
      }
      return processed;
    }
    return value;
  };

  const responsiveStyles = {};
  
  for (const key in stylesObject) {
    const style = stylesObject[key];
    const processedStyle = {};
    
    for (const prop in style) {
      if (prop === 'fontSize' || prop === 'lineHeight') {
        processedStyle[prop] = processValue(style[prop], true);
      } else if (prop === 'width' || prop === 'height') {
        // Handle percentage widths
        if (typeof style[prop] === 'string' && style[prop].includes('%')) {
          processedStyle[prop] = style[prop];
        } else {
          processedStyle[prop] = processValue(style[prop]);
        }
      } else if (prop === 'padding' || prop === 'margin' || 
                 prop.includes('padding') || prop.includes('margin')) {
        processedStyle[prop] = processValue(style[prop]);
      } else if (typeof style[prop] === 'object' && style[prop] !== null) {
        processedStyle[prop] = processValue(style[prop]);
      } else {
        processedStyle[prop] = style[prop];
      }
    }
    
    responsiveStyles[key] = processedStyle;
  }
  
  return StyleSheet.create(responsiveStyles);
};

export default createResponsiveStyles;

