import { Image, type ImageStyle, type StyleProp } from 'react-native';

/** App logo: the same artwork as the app icon (owl), with rounded corners. */
export function Logo({ size = 96, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={require('../../assets/icon.png')}
      accessibilityLabel="QuizBazaar logo"
      style={[{ width: size, height: size, borderRadius: size * 0.22 }, style]}
      resizeMode="contain"
    />
  );
}
