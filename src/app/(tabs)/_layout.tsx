import { Tabs } from 'expo-router/js-tabs';
import { AnimatedTabBar } from '@/components/AnimatedTabBar';

/** Main app tabs. Gameplay screens (levels, quiz, results) live outside this group, so no tab bar or banner during play. */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="categories" />
      <Tabs.Screen name="coins" />
      <Tabs.Screen name="leaderboard" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
