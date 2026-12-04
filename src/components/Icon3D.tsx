import { Image, type ImageStyle, type StyleProp } from 'react-native';

const SOURCES = {
  book: require('../../assets/3d/book.png'),
  bulb: require('../../assets/3d/bulb.png'),
  coin: require('../../assets/3d/coin.png'),
  emptyBox: require('../../assets/3d/emptyBox.png'),
  flame: require('../../assets/3d/flame.png'),
  gamepad: require('../../assets/3d/gamepad.png'),
  gift: require('../../assets/3d/gift.png'),
  heart: require('../../assets/3d/heart.png'),
  heartEmpty: require('../../assets/3d/heartEmpty.png'),
  house: require('../../assets/3d/house.png'),
  lock: require('../../assets/3d/lock.png'),
  medal: require('../../assets/3d/medal.png'),
  owl: require('../../assets/3d/owl.png'),
  profile: require('../../assets/3d/profile.png'),
  rocket: require('../../assets/3d/rocket.png'),
  star: require('../../assets/3d/star.png'),
  trophy: require('../../assets/3d/trophy.png'),
  wifiOff: require('../../assets/3d/wifiOff.png'),
} as const;

export type Icon3DName = keyof typeof SOURCES;

/** Glossy 3D-style illustration. Decorative by default (hidden from screen readers) unless `label` is set. */
export function Icon3D({
  name,
  size = 48,
  style,
  label,
}: {
  name: Icon3DName;
  size?: number;
  style?: StyleProp<ImageStyle>;
  label?: string;
}) {
  return (
    <Image
      source={SOURCES[name]}
      resizeMode="contain"
      accessible={!!label}
      accessibilityLabel={label}
      style={[{ width: size, height: size }, style]}
    />
  );
}
