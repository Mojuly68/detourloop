// "Plan it for me": describe a trip in a sentence, get a real route of real places.
// The AI only chooses and orders places that map data returned; without AI the same screen builds the
// trip from the map-data ranking and labels it that way. Nothing here is invented.
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { uid } from '@/data/repo';
import type { Place, Stop, Trip } from '@/data/types';
import { useStore } from '@/state/store';
import { reverseGeocode } from '@/services/geocoding';
import { getRoute, tripWaypoints } from '@/services/routing';
import { locateOnce } from '@/services/location';
import { discoverNearby, enrich, categoriesForQuestion } from '@/services/places';
import { TripPlanService, type PlanResult } from '@/services/ai';
import { fmtKm } from '@/services/geo';
import { color, radius, space } from '@/theme/tokens';
import { Button, Chip, Icon, Press, SourceTag, T } from '@/components/ui/primitives';
import { PlaceSearch } from '@/components/ui/PlaceSearch';
import { CreditsLink, CreditsScope, Photo } from '@/components/ui/media';

const EXAMPLES = ['A relaxed beach day', 'Waterfalls and a short hike', 'Small towns and good food', 'Scenic views for photos'];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function PlanAi() {
  const insets = useSafeAreaInsets();
  const { profile, saveTrip } = useStore();
  const prefs = profile?.prefs;

  const [request, setRequest] = useState('');
  const [origin, setOrigin] = useState<Place | null>(null);
  const [days, setDays] = useState(1);
  const [locBusy, setLocBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<PlanResult | null>(null);

  async function useMyLocation() {
    setLocBusy(true); setErr(null);
    try { const p = await locateOnce(); setOrigin(await reverseGeocode(p.lat, p.lng)); }
    catch { setErr('Location is not available. Type your starting point instead.'); }
    finally { setLocBusy(false); }
  }

  async function plan() {
    setErr(null); setResult(null);
    if (!origin) return setErr('Where are you starting from?');
    if (request.trim().length < 3) return setErr('Tell me what kind of trip you want, in a few words.');
    setBusy(true);
    try {
      const interests = prefs?.interests ?? [];
      const q = { interests, mode: prefs?.transport ?? 'driving', maxKm: 40, dismissed: profile?.dismissed, affinity: profile?.affinity, limit: 30, categories: categoriesForQuestion(request) };
      const raw = await discoverNearby(origin, q);
      if (!raw.length) { setErr('I could not find mapped places for that near here. Try another start point or a different request.'); return; }
      const rich = await enrich(raw, 18);
      setResult(await TripPlanService.plan({ request, origin, candidates: rich, stopCount: Math.min(8, days * 3), days, interests }));
    } catch {
      setErr('Could not load places right now. The public map servers may be busy. Try again in a moment.');
    } finally { setBusy(false); }
  }

  async function save() {
    if (!result || !origin) return;
    setSaving(true); setErr(null);
    try {
      const start = new Date(); const end = new Date(); end.setDate(end.getDate() + days - 1);
      const stops: Stop[] = result.picks.map(({ d, reason }, i) => ({
        id: uid(), placeId: d.placeId, name: d.name, lat: d.lat, lng: d.lng, category: d.category,
        description: d.summary ?? reason, imageUrl: d.imageUrl, sequence: i, visitMin: d.visitMin, status: 'planned',
      }));
      const transport = prefs?.transport ?? 'driving';
      const pts = tripWaypoints(origin, stops);
      const route = pts.length >= 2 ? await getRoute(pts, transport).catch(() => undefined) : undefined;
      const trip: Trip = {
        id: uid(), title: result.title, origin, startDate: iso(start), endDate: iso(end), days, status: 'planned',
        transport, budget: prefs?.budget ?? 'moderate', interests: prefs?.interests ?? [], style: prefs?.style ?? 'spontaneous',
        maxDetourKm: prefs?.maxDetourKm ?? 16.1, route, stops, coverImage: stops.find((s) => s.imageUrl)?.imageUrl, notes: [], createdAt: new Date().toISOString(),
      };
      await saveTrip(trip);
      router.replace(`/trip/${trip.id}`);
    } catch (e: any) {
      setErr(e?.message ?? 'Could not save the trip. Try again.');
    } finally { setSaving(false); }
  }

  const note = result?.note === 'plan_limit' ? 'You have used this month’s AI plans, so this one is built from map data.'
    : result?.note === 'busy' ? 'AI is busy right now, so this one is built from map data.'
    : result?.note === 'not_available' ? 'AI is not available right now, so this one is built from map data.' : null;

  return (
    <CreditsScope>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: color.paper }}>
        <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Press onPress={() => router.back()} accessibilityLabel="Close" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={24} /></Press>
          <T v="kicker" c={color.teal}>Plan it for me</T>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: insets.bottom + 140, gap: space.xl }} keyboardShouldPersistTaps="handled">
          <T v="h1">What kind of trip do you want?</T>

          <View style={{ gap: space.md }}>
            <TextInput
              value={request} onChangeText={setRequest} multiline maxLength={300}
              placeholder="e.g. a relaxed day with a beach and a good lunch"
              placeholderTextColor={color.gray} accessibilityLabel="Describe your trip"
              style={{ minHeight: 96, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, backgroundColor: '#FFF', padding: space.lg, fontFamily: 'Roboto_400Regular', fontSize: 16, color: color.ink, textAlignVertical: 'top' }}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {EXAMPLES.map((e) => <Chip key={e} label={e} selected={request === e} onPress={() => setRequest(e)} />)}
            </View>
          </View>

          <View style={{ gap: space.md, zIndex: 10 }}>
            <T v="h3">Starting from</T>
            <PlaceSearch placeholder="Starting from" icon="radio-button-on" value={origin} onPick={setOrigin} />
            <Button small v="ghost" icon="locate" label="Use my current location" loading={locBusy} onPress={useMyLocation} style={{ alignSelf: 'flex-start' }} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T v="bodyStrong">{days} day{days === 1 ? '' : 's'}</T>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {[{ icon: 'remove', label: 'Fewer days', f: () => setDays((d) => Math.max(1, d - 1)) }, { icon: 'add', label: 'More days', f: () => setDays((d) => Math.min(3, d + 1)) }].map((b) => (
                <Press key={b.icon} onPress={b.f} accessibilityLabel={b.label} style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF' }}>
                  <Icon name={b.icon} size={20} />
                </Press>
              ))}
            </View>
          </View>

          {err ? <T v="small" c={color.danger} accessibilityRole="text">{err}</T> : null}

          {result ? (
            <View style={{ gap: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
                <T v="h2">{result.title}</T>
                <SourceTag source={result.source} />
              </View>
              <T v="body" c={color.inkSoft}>{result.summary}</T>
              {note ? <T v="small" c={color.inkSoft}>{note}</T> : null}
              {result.picks.map(({ d, reason }, i) => (
                <View key={d.placeId} style={{ flexDirection: 'row', gap: space.md, backgroundColor: '#FFF', borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, padding: space.sm }}>
                  <Photo uri={d.imageUrl} label={d.name} style={{ width: 72, height: 72, borderRadius: radius.md }} />
                  <View style={{ flex: 1, justifyContent: 'center' }}>
                    <T v="bodyStrong" numberOfLines={1}>{i + 1}. {d.name}</T>
                    <T v="micro" c={color.teal}>{d.categoryLabel} · {fmtKm(d.distanceKm)} from start</T>
                    <T v="micro" c={color.inkSoft} numberOfLines={3}>{reason}</T>
                  </View>
                </View>
              ))}
              <T v="micro" c={color.gray}>Distances are straight-line from your start. The route and times are calculated when you save.</T>
              <CreditsLink />
            </View>
          ) : null}
        </ScrollView>

        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.xl, paddingBottom: insets.bottom + space.lg, backgroundColor: 'rgba(248,247,243,0.97)', borderTopWidth: 1, borderTopColor: color.line, gap: space.sm }}>
          {result ? (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button v="secondary" label="Try again" loading={busy} onPress={plan} style={{ flex: 1 }} />
              <Button label="Save this trip" icon="checkmark" loading={saving} onPress={save} style={{ flex: 1.4 }} />
            </View>
          ) : (
            <Button label="Plan it for me" icon="sparkles" loading={busy} onPress={plan} />
          )}
        </View>
      </KeyboardAvoidingView>
    </CreditsScope>
  );
}
