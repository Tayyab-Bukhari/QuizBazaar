import { Image, StyleSheet, Text, View } from 'react-native';
import { radius, useTheme } from '@/theme';

export function Avatar({ name, photo, size = 80 }: { name: string; photo: string | null; size?: number }) {
  const theme = useTheme();
  const box = { width: size, height: size, borderRadius: radius.pill };
  if (photo) {
    return <Image source={{ uri: photo }} style={[box, { backgroundColor: theme.border }]} accessibilityLabel="Profile photo" />;
  }
  return (
    <View style={[box, styles.center, { backgroundColor: theme.primary }]} accessibilityLabel="Profile photo">
      <Text style={{ color: theme.primaryText, fontSize: size * 0.45, fontWeight: '900' }}>
        {name.charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
