// Map test mode (EXPO_PUBLIC_MAP_TEST=1, used only by the Codemagic simulator workflow `ios-map-sim`).
// Shows the real MapView full screen on Richmond, California, with every message from the map page
// written over it and to the device log, so a simulator screenshot shows exactly what the map did.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import MapView from './MapView';
import { config } from '@/services/config';

const HERE = { lat: 37.9358, lng: -122.3478 };

export default function MapTest() {
  const [lines, setLines] = useState<string[]>([]);
  const t0 = useRef(Date.now());
  const onDebug = useCallback((m: any) => {
    const { type, ...rest } = m ?? {};
    const body = typeof rest.msg === 'string' && Object.keys(rest).length === 1 ? rest.msg : JSON.stringify(rest);
    const line = `${((Date.now() - t0.current) / 1000).toFixed(1)}s ${type} ${body}`.slice(0, 220);
    // console.error: release builds only pass errors to the device log, which the simulator workflow saves.
    console.error('[maptest] ' + line);
    setLines((l) => [...l.slice(-34), line]);
  }, []);
  // Is the Mapbox token in this build usable? (Routing and place search try it first.) Logs the answer, never the token.
  useEffect(() => {
    if (!config.mapboxToken) { onDebug({ type: 'mapbox', msg: 'no token in this build' }); return; }
    const kind = config.mapboxToken.slice(0, 3);
    fetch(`https://api.mapbox.com/directions/v5/mapbox/driving/-122.3478,37.9358;-122.2711,37.8044?overview=false&access_token=${config.mapboxToken}`)
      .then(async (r) => onDebug({ type: 'mapbox', msg: `token ${kind}… directions HTTP ${r.status} ${(await r.text()).slice(0, 90)}` }))
      .catch((e) => onDebug({ type: 'mapbox', msg: `token ${kind}… directions failed ${String(e?.message ?? e).slice(0, 60)}` }));
  }, [onDebug]);
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <MapView style={{ flex: 1 }} center={[HERE.lng, HERE.lat]} zoom={12} markers={[{ id: 'me', kind: 'me', lat: HERE.lat, lng: HERE.lng }]} onDebug={onDebug} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '55%', backgroundColor: 'rgba(255,255,255,0.86)', padding: 6 }}>
        {lines.map((l, i) => <Text key={i} style={{ fontSize: 9, fontFamily: 'Menlo', color: /err|fail|lost/i.test(l) ? '#B00020' : '#111' }}>{l}</Text>)}
      </View>
    </View>
  );
}
