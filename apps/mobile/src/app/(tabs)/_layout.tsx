import React, { useEffect } from 'react';
import { Redirect, Tabs, useRouter } from 'expo-router';
import { useStore } from '@/state/store';
import { Loading } from '@/components/ui/primitives';
import { TabBar, type TabDef } from '@/components/ui/TabBar';

const TABS: TabDef[] = [
  { name: 'index', title: 'Discover', icon: 'compass-outline', active: 'compass' },
  { name: 'explore', title: 'Explore', icon: 'map-outline', active: 'map' },
  { name: 'replay', title: 'Replay', icon: 'film-outline', active: 'film', center: true },
  { name: 'journeys', title: 'Journeys', icon: 'albums-outline', active: 'albums' },
  { name: 'profile', title: 'Profile', icon: 'person-outline', active: 'person' },
];

export default function TabLayout() {
  const { ready, profile } = useStore();
  const router = useRouter();
  // Simulator probe only (Codemagic workflow ios-duo-sim sets EXPO_PUBLIC_DUO_TEST=1): visit each tab on a timer, so a
  // screenshot run can see every screen without taps. Never set in the TestFlight or Play builds.
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_DUO_TEST !== '1' || !ready || !profile) return;
    const tour = ['/explore', '/replay', '/journeys', '/profile'];
    const timers = tour.map((path, i) => setTimeout(() => router.navigate(path as any), (i + 1) * 12000));
    return () => timers.forEach(clearTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, !!profile]);
  if (!ready) return <Loading label="Getting your journeys" />;
  if (!profile) return <Redirect href="/welcome" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <TabBar {...p} tabs={TABS} />}>
      {TABS.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />)}
    </Tabs>
  );
}
