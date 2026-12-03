// Photography components. Real images only (Wikipedia/Commons or the user's own).
// When none exists, a designed typographic placeholder — never an unrelated stock photo.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Linking, View, type StyleProp, type ViewStyle , StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { color, radius, shadow, space } from '@/theme/tokens';
import { sizedThumb, smallerThumb, wikiSummary, type WikiSummary } from '@/services/photos';
import { imageSource } from '@/services/http';
import { SOURCE_CREDITS, creditFor, knownCredit, type CreditStatus, type PhotoCredit } from '@/services/credits';
import { Button, Icon, Press, Skeleton, T } from './primitives';
import { Sheet } from './Sheet';

export function useWiki(ref?: string) {
  const [s, setS] = useState<WikiSummary | null | undefined>(ref ? undefined : null);
  useEffect(() => {
    let live = true;
    if (!ref) { setS(null); return; }
    wikiSummary(ref).then((r) => live && setS(r));
    return () => { live = false; };
  }, [ref]);
  return s; // undefined = loading, null = none
}

export function Placeholder({ label, icon = 'image-outline', style }: { label?: string; icon?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={[color.teal, color.ocean]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      <Icon name={icon} size={30} color="rgba(233,228,217,0.55)" />
      {label ? <T v="micro" c="rgba(233,228,217,0.7)" style={{ marginTop: 6, textAlign: 'center', paddingHorizontal: space.md }} numberOfLines={2}>{label}</T> : null}
    </LinearGradient>
  );
}

/**
 * A photo. Wikimedia images are shown only if their licence allows it (see services/credits),
 * and their credit is registered with the screen's Credits sheet. `info` adds a small ⓘ that
 * opens this photo's credit — use it on large photos only, to keep screens clean.
 */
export function Photo({ uri, style, label, icon, contentFit = 'cover', info }: { uri?: string | null; style?: StyleProp<ViewStyle>; label?: string; icon?: string; contentFit?: 'cover' | 'contain'; info?: boolean }) {
  const [src, setSrc] = useState(uri);
  const [failed, setFailed] = useState(false);
  const status = usePhotoCredit(uri);
  const [open, setOpen] = useState(false);
  useEffect(() => { setSrc(uri); setFailed(false); }, [uri]);
  if (!src || failed || status?.kind === 'blocked') return <Placeholder label={label} icon={icon} style={style} />;
  // While the licence is being checked, keep the frame without showing the image.
  if (!status) return <View style={[{ overflow: 'hidden', backgroundColor: color.tile }, style]} />;
  const credit = status.kind === 'ok' ? status.credit : undefined;
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: color.ocean }, style]}>
      <Image source={imageSource(src)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit={contentFit} transition={350}
        onError={() => { const s = smallerThumb(src); if (s && s !== src) setSrc(s); else setFailed(true); }} accessibilityLabel={label} />
      {info && credit ? (
        <>
          <Press onPress={() => setOpen(true)} accessibilityLabel={`Photo credit: ${credit.title}`} hitSlop={10}
            style={{ position: 'absolute', right: 8, bottom: 8, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(10,20,26,0.38)', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="information" size={13} color="rgba(255,255,255,0.95)" />
          </Press>
          <CreditsSheet visible={open} onClose={() => setOpen(false)} credits={[credit]} title="Photo credit" />
        </>
      ) : null}
    </View>
  );
}

// ── Credits: collected per screen, shown one tap away ─────────────────────────────────────
type CreditsRegistry = { add: (c: PhotoCredit) => () => void };
const CreditsCtx = createContext<CreditsRegistry | null>(null);

/** Licence status for a photo URL, and registers its credit with the surrounding CreditsScope. */
function usePhotoCredit(uri?: string | null): CreditStatus | undefined {
  const [status, setStatus] = useState<CreditStatus | undefined>(() => knownCredit(uri));
  const reg = useContext(CreditsCtx);
  useEffect(() => {
    let live = true;
    const known = knownCredit(uri);
    setStatus(known);
    // Commons photos show at once ('free'); the credit (or a rare block) is filled in when the lookup returns.
    if (known.kind === 'free') creditFor(uri).then((s) => live && setStatus(s));
    return () => { live = false; };
  }, [uri]);
  useEffect(() => {
    if (reg && status?.kind === 'ok') return reg.add(status.credit);
  }, [reg, status]);
  return status;
}

/** Wrap a screen so its photos' credits can be listed by <CreditsLink />. */
export function CreditsScope({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<{ credit: PhotoCredit; n: number }[]>([]);
  const reg = useMemo<CreditsRegistry>(() => ({
    add(c) {
      setList((l) => {
        const hit = l.find((x) => x.credit.file === c.file);
        return hit ? l.map((x) => (x === hit ? { ...x, n: x.n + 1 } : x)) : [...l, { credit: c, n: 1 }];
      });
      return () => setList((l) => l.flatMap((x) => (x.credit.file !== c.file ? [x] : x.n > 1 ? [{ ...x, n: x.n - 1 }] : [])));
    },
  }), []);
  return (
    <CreditsCtx.Provider value={reg}>
      <ScreenCreditsCtx.Provider value={list.map((x) => x.credit)}>{children}</ScreenCreditsCtx.Provider>
    </CreditsCtx.Provider>
  );
}
const ScreenCreditsCtx = createContext<PhotoCredit[]>([]);

/** A quiet "Credits" link that lists this screen's photo credits and the data sources. */
export function CreditsLink({ style, tone = 'dark' }: { style?: StyleProp<ViewStyle>; tone?: 'dark' | 'light' }) {
  const credits = useContext(ScreenCreditsCtx);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Press onPress={() => setOpen(true)} accessibilityRole="link" accessibilityLabel="Photo credits and sources" style={[{ alignSelf: 'flex-start', paddingVertical: 6 }, style]}>
        <T v="micro" c={tone === 'light' ? 'rgba(255,255,255,0.75)' : color.gray} style={{ textDecorationLine: 'underline' }}>Credits</T>
      </Press>
      <CreditsSheet visible={open} onClose={() => setOpen(false)} credits={credits} sources />
    </>
  );
}

/** Sheet listing photo credits (photographer, licence, link to the original) and, optionally, data sources. */
export function CreditsSheet({ visible, onClose, credits, sources, title = 'Credits' }: { visible: boolean; onClose: () => void; credits: PhotoCredit[]; sources?: boolean; title?: string }) {
  return (
    <Sheet visible={visible} onClose={onClose} label={title}>
      <T v="h3">{title}</T>
      {credits.length ? credits.map((c) => (
        <View key={c.file} style={{ gap: 2 }}>
          <T v="bodyStrong" numberOfLines={2}>{c.title}</T>
          <T v="small" c={color.inkSoft}>{c.author ? `By ${c.author}` : 'Author not stated'}</T>
          <View style={{ flexDirection: 'row', gap: space.lg, flexWrap: 'wrap' }}>
            <Press onPress={() => c.licenseUrl && Linking.openURL(c.licenseUrl)} accessibilityRole="link" disabled={!c.licenseUrl}>
              <T v="small" c={color.teal} style={c.licenseUrl ? { textDecorationLine: 'underline' } : undefined}>{c.license}</T>
            </Press>
            <Press onPress={() => Linking.openURL(c.sourceUrl)} accessibilityRole="link">
              <T v="small" c={color.teal} style={{ textDecorationLine: 'underline' }}>Original on Wikimedia Commons</T>
            </Press>
          </View>
        </View>
      )) : sources ? <T v="small" c={color.inkSoft}>No Wikimedia photos on this screen right now.</T> : null}
      {sources ? (
        <View style={{ gap: 6, marginTop: space.sm }}>
          <T v="label" c={color.inkSoft}>Sources</T>
          {SOURCE_CREDITS.map((s) => (
            <Press key={s.text} onPress={() => Linking.openURL(s.url)} accessibilityRole="link">
              <T v="small" c={color.teal} style={{ textDecorationLine: 'underline' }}>{s.text}</T>
            </Press>
          ))}
        </View>
      ) : null}
      <Button v="secondary" label="Done" onPress={onClose} />
    </Sheet>
  );
}

/** Editorial photo card with gradient and overlaid title. Image from a Wikipedia title. */
export function WikiCard({ wiki, title, kicker, line, width, height, onPress, big, inset }: { wiki: string; title?: string; kicker?: string; line?: string; width: number | `${number}%`; height: number; onPress?: (s: WikiSummary | null) => void; big?: boolean; inset?: boolean }) {
  const s = useWiki(wiki);
  const img = s ? sizedThumb(s.thumb, big ? 1200 : 700) ?? s.image : undefined;
  if (inset) {
    // Photo with its own corners, title and one line underneath. No frame.
    // (Photo credits are collected once at the bottom of the screen.)
    const ph = Math.round(height * 0.74);
    return (
      <Press onPress={() => onPress?.(s ?? null)} accessibilityLabel={title ?? wiki} style={{ width, height }}>
        <View style={{ height: ph, borderRadius: radius.md, overflow: 'hidden', backgroundColor: color.tile }}>
          {s === undefined ? <Skeleton w="100%" h={ph} r={0} /> : <Photo uri={img} label={title ?? wiki} style={StyleSheet.absoluteFill} />}
        </View>
        <View style={{ paddingTop: 8, gap: 1 }}>
          <T v="bodyStrong" numberOfLines={1} style={{ fontSize: 14.5 }}>{title ?? s?.title ?? wiki}</T>
          {kicker || line ? <T v="micro" c={color.inkSoft} numberOfLines={1}>{line ?? kicker}</T> : null}
        </View>
      </Press>
    );
  }
  return (
    <Press onPress={() => onPress?.(s ?? null)} accessibilityLabel={title ?? wiki} style={{ width, height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.ocean }}>
      {s === undefined ? <Skeleton w="100%" h={height} r={0} /> : <Photo uri={img} label={title ?? wiki} style={StyleSheet.absoluteFill} />}
      <LinearGradient colors={['transparent', 'rgba(12,24,32,0.78)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.65 }} />
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.lg, gap: 2 }}>
        {kicker ? <T v="kicker" c={color.sand}>{kicker}</T> : null}
        <T v={big ? 'h2' : 'h3'} c={color.white} numberOfLines={2}>{title ?? s?.title ?? wiki}</T>
        {line ? <T v="small" c="rgba(248,247,243,0.85)" numberOfLines={2}>{line}</T> : null}
      </View>
    </Press>
  );
}
