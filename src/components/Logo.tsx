import { Image, type ImageStyle, type StyleProp } from 'react-native';

/** App logo (question + answer bubbles). Transparent background, works on light and dark. */
export function Logo({ size = 96, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={require('../../assets/splash-icon.png')}
      accessibilityLabel="QuizBazaar logo"
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
    />
  );
}
