// Native map (iOS / Android): the shared MapLibre runtime inside a WebView.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Press, T } from '@/components/ui/primitives';
import { WebView as RNWebView } from 'react-native-webview';
const WebView = RNWebView as any;
import { config } from '@/services/config';
import { MAPLIBRE_CSS, MAPLIBRE_JS, RUNTIME, type MapProps } from './runtime';

export default function MapView({ style, onMarkerPress, onMapPress, ...props }: MapProps & { style?: StyleProp<ViewStyle>; onMarkerPress?: (id: string) => void; onMapPress?: () => void }) {
  const ref = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [drawn, setDrawn] = useState(false);       // the map has actually painted
  const [problem, setProblem] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);        // bump to reload the web view
  const [hard, setHard] = useState<string | null>(null); // painted but empty: tiles never drew

  // If the map has not painted after 12 s, say so and offer a retry instead of leaving a blank box.
  useEffect(() => {
    setDrawn(false); setReady(false);
    const t = setTimeout(() => setProblem((p) => p ?? 'The map is taking too long to load.'), 12000);
    return () => clearTimeout(t);
  }, [attempt]);
  useEffect(() => { if (drawn) setProblem(null); }, [drawn]);
  const full = { ...props, mapboxToken: config.mapboxToken };
  const initial = useRef(full);

  const html = useMemo(() => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="${MAPLIBRE_CSS}">
<style>html,body,#m{margin:0;height:100%;background:#EDE8DE}</style>
<script src="${MAPLIBRE_JS}"></script></head><body><div id="m"></div>
<script>${RUNTIME}
var emit=function(e){window.ReactNativeWebView.postMessage(JSON.stringify(e))};
window.__map=createDetourMap(maplibregl,document.getElementById('m'),emit,${JSON.stringify(initial.current)});
window.__update=function(p){window.__map.update(p)};
</script></body></html>`, []);

  const json = JSON.stringify(full);
  useEffect(() => {
    if (ready) ref.current?.injectJavaScript(`window.__update(${json});true;`);
  }, [json, ready]);

  return (
    <View style={[{ backgroundColor: '#EDE8DE', overflow: 'hidden' }, style]}>
      <WebView
        key={attempt}
        ref={ref}
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://studio-vektor.com/detourloop/' }}
        style={{ flex: 1, backgroundColor: 'transparent' }}
        onMessage={(e: any) => {
          try {
            const m = JSON.parse(e.nativeEvent.data);
            if (m.type === 'ready') setReady(true);
            if (m.type === 'idle') setDrawn(true);
            if (m.type === 'maperror') { if (m.hard) setHard(m.msg); else setProblem(m.msg); }
            if (m.type === 'marker') onMarkerPress?.(m.id);
            if (m.type === 'mapclick') onMapPress?.();
          } catch {}
        }}
        javaScriptEnabled
        scrollEnabled={false}
        setSupportMultipleWindows={false}
        onError={(e: any) => setProblem(e?.nativeEvent?.description ?? 'The map page could not load.')}
        onHttpError={(e: any) => setProblem(`Map server answered ${e?.nativeEvent?.statusCode ?? 'with an error'}.`)}
        accessibilityLabel="Map"
      />
      {(problem && !drawn) || hard ? (
        <Press onPress={() => { setProblem(null); setHard(null); setAttempt((n) => n + 1); }} accessibilityLabel="Retry loading the map"
          style={{ position: 'absolute', left: 16, right: 16, top: '38%', alignItems: 'center', gap: 4, padding: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.94)' }}>
          <T v="bodyStrong">The map did not load</T>
          <T v="small" c="#4F5E66" style={{ textAlign: 'center' }}>{hard ?? problem}</T>
          <T v="small" c="#1E7C82">Tap to try again</T>
        </Press>
      ) : null}
    </View>
  );
}
