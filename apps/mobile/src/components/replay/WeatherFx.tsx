// Weather effects drawn over a TravelReplay slide, from the real weather on the day (Open-Meteo history).
// Rain, snow, storm flashes, fog and a warm sun glow, plus a small temperature chip.
// Purely visual and never touches the photo; it is hidden when the weather could not be looked up.
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import type { DayWeather } from '@/services/weather';
import { fmtTemp } from '@/services/units';
import { T } from '@/components/ui/primitives';

const N: Record<DayWeather['kind'], number> = { clear: 0, cloud: 0, fog: 0, rain: 34, snow: 28, storm: 44 };

function Drop({ kind, w, h, seed }: { kind: 'rain' | 'snow'; w: number; h: number; seed: number }) {
  const p = useSharedValue(0);
  // Stable pseudo-random spread so the layout does not jump between renders.
  const r = (n: number) => { const x = Math.sin(seed * 9301 + n * 49297) * 233280; return x - Math.floor(x); };
  const dur = kind === 'rain' ? 650 + r(1) * 450 : 3200 + r(1) * 2600;
  useEffect(() => {
    p.value = 0;
    p.value = withDelay(r(2) * dur, withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const x0 = r(3) * w;
  const sway = kind === 'snow' ? (r(4) - 0.5) * 36 : -h * 0.06;
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -20 + p.value * (h + 40) }, { translateX: p.value * sway }] }));
  const size = kind === 'rain' ? { width: 1.5, height: 14 + r(5) * 12, borderRadius: 1 } : { width: 3 + r(5) * 4, height: 3 + r(5) * 4, borderRadius: 4 };
  return <Animated.View style={[{ position: 'absolute', left: x0, top: 0, backgroundColor: kind === 'rain' ? 'rgba(210,228,240,0.65)' : 'rgba(255,255,255,0.9)', opacity: 0.55 + r(6) * 0.4 }, size, st]} />;
}

function Flash() {
  const o = useSharedValue(0);
  useEffect(() => {
    o.value = withRepeat(withSequence(withDelay(2600, withTiming(0.55, { duration: 60 })), withTiming(0, { duration: 140 }), withTiming(0.35, { duration: 60 }), withTiming(0, { duration: 260 })), -1, false);
    return () => cancelAnimation(o);
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff' }, st]} />;
}

export function WeatherFx({ weather, width, height }: { weather: DayWeather; width: number; height: number }) {
  const kind = weather.kind;
  const drops = useMemo(() => Array.from({ length: N[kind] }, (_, i) => i + 1), [kind]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {kind === 'clear' ? <LinearGradient colors={['rgba(255,214,140,0.45)', 'rgba(255,214,140,0)']} start={{ x: 1, y: 0 }} end={{ x: 0.2, y: 0.5 }} style={StyleSheet.absoluteFill} /> : null}
      {kind === 'cloud' ? <LinearGradient colors={['rgba(120,135,148,0.38)', 'rgba(120,135,148,0)']} style={[StyleSheet.absoluteFill, { height: '55%' }]} /> : null}
      {kind === 'fog' ? <LinearGradient colors={['rgba(235,238,240,0.5)', 'rgba(235,238,240,0.18)', 'rgba(235,238,240,0.5)']} style={StyleSheet.absoluteFill} /> : null}
      {kind === 'rain' || kind === 'storm' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(25,42,58,0.22)' }]} /> : null}
      {drops.map((i) => <Drop key={i} kind={kind === 'snow' ? 'snow' : 'rain'} w={width} h={height} seed={i} />)}
      {kind === 'storm' ? <Flash /> : null}
      <View style={{ position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: 'rgba(5,9,12,0.55)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 }}>
        <T v="micro" c="#fff">{`${weather.label} · ${fmtTemp(weather.maxC)}`}</T>
      </View>
    </View>
  );
}
