// REPLAY tab — the creator's home. A hero that shows what a Replay is (or your latest one), the five looks,
// the formats, how it works, what you get, and every completed trip as a story.
// Honest by design: the in-app film is a PREVIEW. Saving a video file needs a render service that is not switched on,
// so the tab says "screen-record the preview" instead of promising an export.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { repo } from '@/data/repo';
import type { Replay, Trip } from '@/data/types';
import { useStore } from '@/state/store';
import { color, radius, shadow, space } from '@/theme/tokens';
import { Button, Icon, Pill, Press, T } from '@/components/ui/primitives';
import { CreditsLink, CreditsScope, Photo, useWiki } from '@/components/ui/media';
import { tripDateLabel } from '@/components/ui/TripCard';
import { sizedThumb } from '@/services/photos';
import { TEMPLATES, type Template } from '@/components/replay/ReplayPlayer';

// Real public photos for the sample reel (Wikipedia / Wikimedia Commons, credited under the photo).
const SAMPLE = [
  { wiki: 'Bixby Creek Bridge', caption: 'Bixby Creek Bridge' },
  { wiki: 'McWay Falls', caption: 'McWay Falls' },
  { wiki: 'Big Sur', caption: 'Big Sur coast' },
  { wiki: 'Hearst Castle', caption: 'Hearst Castle' },
];

export default function ReplayTab() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 480);
  const { trips } = useStore();
  const done = trips.filter((t) => t.status === 'completed');
  const active = trips.find((t) => t.status === 'active');
  const [replays, setReplays] = useState<Record<string, Replay | null>>({});

  useEffect(() => {
    Promise.all(done.map(async (t) => [t.id, await repo.getReplay(t.id)] as const)).then((pairs) => setReplays(Object.fromEntries(pairs)));
  }, [done.length]); // eslint-disable-line

  const latest = done[0];
  const latestReplay = latest ? replays[latest.id] : null;
  const phoneW = Math.min(w * 0.58, 250);

  return (
    <CreditsScope>
      <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingBottom: 48 }}>
        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <View style={{ backgroundColor: color.oceanDeep, paddingTop: insets.top + space.xl, paddingBottom: space.xxl, paddingHorizontal: space.xl, gap: space.lg, alignItems: 'center' }}>
          <View style={{ alignSelf: 'stretch', gap: 6 }}>
            <T v="kicker" c={color.sand}>Replay studio</T>
            <T v="hero" c={color.white} style={{ fontSize: 40, lineHeight: 42 }}>Turn every trip into content.</T>
            <T v="body" c="rgba(248,247,243,0.82)">Your route, stops, photos and notes become a film you can preview in the shape your platform uses.</T>
          </View>

          {latest ? (
            <PhoneFrame width={phoneW} onPress={() => router.push(`/replay/${latest.id}`)} label={`${latestReplay ? 'Open replay' : 'Create replay'} for ${latest.title}`}>
              <Photo uri={latestReplay?.coverImage ?? latest.coverImage} label={latest.title} icon="film-outline" style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['rgba(12,24,32,0.45)', 'transparent', 'rgba(12,24,32,0.92)']} style={StyleSheet.absoluteFill} />
              <View style={{ position: 'absolute', top: 14, left: 14 }}>
                <Pill tone={latestReplay ? 'sand' : 'glass'} icon={latestReplay ? 'film' : 'sparkles'} label={latestReplay ? 'Your latest replay' : 'Ready to replay'} />
              </View>
              <PlayDisc />
              <View style={{ position: 'absolute', left: 16, right: 16, bottom: 18, gap: 3 }}>
                <T v="h2" c={color.white} numberOfLines={2}>{latestReplay?.title ?? latest.title}</T>
                <T v="micro" c="rgba(248,247,243,0.85)">{tripDateLabel(latest)} · {latest.stops.filter((s) => s.status !== 'skipped').length} stops</T>
              </View>
            </PhoneFrame>
          ) : (
            <SampleReel width={phoneW} />
          )}

          <View style={{ alignSelf: 'stretch', gap: space.sm }}>
            {latest ? (
              <Button v="sand" icon={latestReplay ? 'play' : 'film'} label={latestReplay ? 'Play my latest replay' : 'Create my replay'} onPress={() => router.push(`/replay/${latest.id}`)} />
            ) : active ? (
              <Button v="sand" icon="navigate" label={`Continue “${active.title}”`} onPress={() => router.push({ pathname: '/explore', params: { trip: active.id } })} />
            ) : (
              <Button v="sand" icon="sparkles" label="Plan a trip to make yours" onPress={() => router.push('/plan')} />
            )}
            <T v="micro" c="rgba(248,247,243,0.65)" style={{ textAlign: 'center' }}>
              {latest ? 'Plays in the app. Screen-record the preview to post it.' : active ? 'End your trip and your replay is ready to make.' : 'Sample from public photos. Yours uses your own route and photos.'}
            </T>
          </View>
        </View>

        {/* ── Looks ────────────────────────────────────────────────────────── */}
        <Section kicker="Five looks" title="Pick how it feels">
          <LooksRow />
          <T v="micro" c={color.gray} style={{ marginHorizontal: space.xl }}>Illustrations on a public photo. Your replay uses your own photos, stops and dates.</T>
        </Section>

        {/* ── Formats ──────────────────────────────────────────────────────── */}
        <Section kicker="Formats" title="Made for where you post">
          <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: space.xl }}>
            <Format icon="phone-portrait-outline" ratio="9:16" use="Reels, TikTok, Stories" />
            <Format icon="square-outline" ratio="1:1" use="Feed posts" />
            <Format icon="tablet-landscape-outline" ratio="16:9" use="YouTube, widescreen" />
          </View>
        </Section>

        {/* ── How it works ─────────────────────────────────────────────────── */}
        <Section kicker="How it works" title="Three steps">
          <View style={{ paddingHorizontal: space.xl, gap: space.md }}>
            <Step n="1" icon="map-outline" title="Plan and pin your stops" body="Real places along your route, each with a photo and a short story." />
            <Step n="2" icon="camera-outline" title="Add photos and notes" body="Each one is pinned to the place and time you took it." />
            <Step n="3" icon="film-outline" title="Replay it" body="Watch the route unfold, edit the story, and share it as text or record the preview." />
          </View>
        </Section>

        {/* ── Toolkit ──────────────────────────────────────────────────────── */}
        <Section kicker="In every replay" title="What you get">
          <View style={{ marginHorizontal: space.xl, borderRadius: radius.lg, backgroundColor: color.cream, padding: space.lg, gap: space.lg }}>
            <Feature icon="trail-sign-outline" title="Animated route" body="Your journey draws itself across the map, stop by stop." />
            <Feature icon="images-outline" title="Photo timeline" body="Day by day, with captions, favourites and a cover you choose." />
            <Feature icon="albums-outline" title="Memory cards" body="One card per stop with its name, date and coordinates." />
            <Feature icon="create-outline" title="A story you can edit" body="A first draft from your trip. Rewrite it in your voice." />
            <Feature icon="eye-off-outline" title="You choose what's shared" body="Hide any photo. Notes, budget and email are never included." />
          </View>
        </Section>

        {/* ── Your replays ─────────────────────────────────────────────────── */}
        {done.length > 0 ? (
          <Section kicker="Your library" title={done.length === 1 ? 'Your replay' : `Your ${done.length} replays`}>
            <View style={{ paddingHorizontal: space.xl, gap: space.lg }}>
              {done.map((t, i) => <ReplayCard key={t.id} trip={t} replay={replays[t.id]} index={i} />)}
            </View>
          </Section>
        ) : (
          <View style={{ marginHorizontal: space.xl, marginTop: space.xxl, padding: space.xl, borderRadius: radius.lg, backgroundColor: color.ocean, gap: space.md }}>
            <T v="h2" c={color.white}>Your first replay is one trip away.</T>
            <T v="small" c="rgba(248,247,243,0.8)">When you end a trip, DetourLoop gathers the route, stops, photos and notes into your replay.</T>
            {active ? <Button v="sand" icon="navigate" label="Continue your trip" onPress={() => router.push({ pathname: '/explore', params: { trip: active.id } })} /> : <Button v="sand" icon="sparkles" label="Plan a trip" onPress={() => router.push('/plan')} />}
          </View>
        )}

        <CreditsLink style={{ marginHorizontal: space.xl, marginTop: space.xl }} />
      </ScrollView>
    </CreditsScope>
  );
}

function Section({ kicker, title, children }: { kicker: string; title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: space.xxl, gap: space.lg }}>
      <View style={{ paddingHorizontal: space.xl, gap: 2 }}>
        <T v="kicker" c={color.teal}>{kicker}</T>
        <T v="h1">{title}</T>
      </View>
      {children}
    </View>
  );
}

/** A 9:16 phone-shaped frame. Pressable when `onPress` is given. */
function PhoneFrame({ width, children, onPress, label }: { width: number; children: React.ReactNode; onPress?: () => void; label?: string }) {
  const inner = <View style={{ width, aspectRatio: 9 / 16, borderRadius: 30, overflow: 'hidden', backgroundColor: color.ocean, borderWidth: 3, borderColor: color.sand }}>{children}</View>;
  return onPress ? <Press onPress={onPress} accessibilityLabel={label} style={shadow.card}>{inner}</Press> : <View style={shadow.card}>{inner}</View>;
}

function PlayDisc() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(248,247,243,0.92)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="play" size={28} color={color.ocean} />
      </View>
    </View>
  );
}

/** Cross-fading reel of real public photos, labelled as a sample. */
function SampleReel({ width }: { width: number }) {
  const a = useWiki(SAMPLE[0].wiki), b = useWiki(SAMPLE[1].wiki), c = useWiki(SAMPLE[2].wiki), d = useWiki(SAMPLE[3].wiki);
  const uris = [a, b, c, d].map((s) => (s ? sizedThumb(s.thumb, 700) ?? s.image : undefined));
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => (n + 1) % SAMPLE.length), 2600); return () => clearInterval(t); }, []);
  return (
    <PhoneFrame width={width}>
      <Animated.View key={i} entering={FadeIn.duration(700)} style={StyleSheet.absoluteFill}>
        <Photo uri={uris[i]} label={SAMPLE[i].caption} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <LinearGradient colors={['rgba(12,24,32,0.5)', 'transparent', 'rgba(12,24,32,0.92)']} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={{ position: 'absolute', top: 14, left: 14, right: 14, gap: 8 }} pointerEvents="none">
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {SAMPLE.map((_, k) => <View key={k} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: k <= i ? color.white : 'rgba(255,255,255,0.35)' }} />)}
        </View>
        <Pill tone="glass" icon="film" label="Sample" />
      </View>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 18, gap: 3 }} pointerEvents="none">
        <T v="kicker" c={color.sand}>Stop {i + 1} of {SAMPLE.length}</T>
        <T v="h2" c={color.white}>{SAMPLE[i].caption}</T>
        <T v="micro" c="rgba(248,247,243,0.8)">Pacific Coast Highway</T>
      </View>
    </PhoneFrame>
  );
}

/** Small typographic illustrations of the five looks, on one public photo. */
function LooksRow() {
  const s = useWiki('McWay Falls');
  const uri = s ? sizedThumb(s.thumb, 500) ?? s.image : undefined;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md }}>
      {TEMPLATES.map((t) => (
        <View key={t.key} style={{ width: 112, gap: 8 }}>
          <View style={[{ width: 112, height: 199, borderRadius: 16, overflow: 'hidden', backgroundColor: color.ocean }, shadow.card]}>
            <Photo uri={uri} label="McWay Falls" style={StyleSheet.absoluteFill} />
            <LookOverlay k={t.key} />
          </View>
          <View>
            <T v="bodyStrong">{t.label}</T>
            <T v="micro" c={color.inkSoft}>{t.line}</T>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

function LookOverlay({ k }: { k: Template }) {
  const shade = <LinearGradient colors={['transparent', 'rgba(12,24,32,0.8)']} style={StyleSheet.absoluteFill} pointerEvents="none" />;
  if (k === 'cinematic') {
    return (<>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 34, backgroundColor: '#000' }} />
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 34, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
        <T v="micro" c="#FFF" style={{ fontSize: 8, letterSpacing: 2 }}>BIG SUR · DAY 1</T>
      </View>
    </>);
  }
  if (k === 'adventure') {
    return (<>{shade}
      <View style={{ position: 'absolute', left: 10, bottom: 14 }}>
        <T v="kicker" c={color.sand} style={{ fontSize: 9 }}>DAY 1</T>
        <T v="h2" c="#FFF" style={{ fontSize: 24, lineHeight: 24, fontFamily: 'Roboto_700Bold' }}>BIG{'\n'}SUR</T>
      </View>
    </>);
  }
  if (k === 'documentary') {
    return (<>{shade}
      <View style={{ position: 'absolute', left: 10, right: 10, bottom: 12, gap: 2 }}>
        <T v="micro" c={color.sand} style={{ fontSize: 8 }}>SEP 4 · 36.27, -121.81</T>
        <T v="small" c="#FFF" numberOfLines={2} style={{ fontSize: 11, lineHeight: 14 }}>McWay Falls drops straight onto the beach.</T>
      </View>
    </>);
  }
  if (k === 'social') {
    return (<>{shade}
      <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: color.sand, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}><T v="micro" c={color.oceanDeep} style={{ fontSize: 9 }}>STOP 3 OF 5</T></View>
      <View style={{ position: 'absolute', left: 8, right: 8, bottom: 16, alignItems: 'center' }}>
        <T v="h2" c="#FFF" style={{ fontSize: 22, lineHeight: 24, textAlign: 'center' }}>McWay{'\n'}Falls</T>
      </View>
    </>);
  }
  return (<>{shade}
    <View style={{ position: 'absolute', left: 12, bottom: 14 }}>
      <T v="small" c="#FFF" style={{ fontFamily: 'Roboto_300Light', fontSize: 15 }}>Big Sur</T>
      <T v="micro" c="rgba(255,255,255,0.8)" style={{ fontSize: 9 }}>September</T>
    </View>
  </>);
}

function Format({ icon, ratio, use }: { icon: string; ratio: string; use: string }) {
  return (
    <View style={{ flex: 1, padding: space.md, borderRadius: radius.lg, backgroundColor: color.ocean, gap: 8, alignItems: 'flex-start' }}>
      <Icon name={icon} size={26} color={color.sand} />
      <View>
        <T v="h3" c={color.white}>{ratio}</T>
        <T v="micro" c="rgba(248,247,243,0.78)">{use}</T>
      </View>
    </View>
  );
}

function Step({ n, icon, title, body }: { n: string; icon: string; title: string; body: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.lg, borderRadius: radius.lg, backgroundColor: '#FFF', borderWidth: 1, borderColor: color.line }}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color.ocean, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={24} color={color.sand} />
      </View>
      <View style={{ flex: 1 }}>
        <T v="bodyStrong">{n}. {title}</T>
        <T v="small" c={color.inkSoft}>{body}</T>
      </View>
    </View>
  );
}

function Feature({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color.ocean, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={19} color={color.sand} />
      </View>
      <View style={{ flex: 1 }}>
        <T v="bodyStrong">{title}</T>
        <T v="small" c={color.inkSoft}>{body}</T>
      </View>
    </View>
  );
}

function ReplayCard({ trip: t, replay: r, index }: { trip: Trip; replay?: Replay | null; index: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 70)}>
      <Press onPress={() => router.push(`/replay/${t.id}`)} accessibilityLabel={`${r ? 'Open replay' : 'Create replay'} for ${t.title}`} style={{ height: 300, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.ocean }}>
        <Photo uri={r?.coverImage ?? t.coverImage} label={t.title} icon="film-outline" style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['transparent', 'rgba(12,24,32,0.9)']} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', top: space.md, left: space.md }}>
          <Pill tone={r ? 'sand' : 'glass'} icon={r ? 'film' : 'sparkles'} label={r ? (r.visibility === 'private' ? 'Replay · private' : `Replay · ${r.visibility}`) : 'Ready to replay'} />
        </View>
        <PlayDisc />
        <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.lg, gap: 4 }}>
          <T v="h1" c={color.white} numberOfLines={2}>{r?.title ?? t.title}</T>
          <T v="small" c="rgba(248,247,243,0.85)">{tripDateLabel(t)} · {t.stops.filter((s) => s.status !== 'skipped').length} stops</T>
        </View>
      </Press>
    </Animated.View>
  );
}
