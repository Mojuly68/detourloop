// Native map (iOS / Android): the shared MapLibre runtime inside a WebView.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Press, T } from '@/components/ui/primitives';
import { WebView as RNWebView } from 'react-native-webview';
import { fetch as expoFetch } from 'expo/fetch';
const WebView = RNWebView as any;
import { config } from '@/services/config';
import { MAPLIBRE_CSS, MAPLIBRE_JS, RUNTIME, type MapProps } from './runtime';

export default function MapView({ style, onMarkerPress, onMapPress, onDebug, ...props }: MapProps & { style?: StyleProp<ViewStyle>; onMarkerPress?: (id: string) => void; onMapPress?: () => void; /** Map test mode: every message from the map page, plus page errors and engine stats. */ onDebug?: (m: any) => void }) {
  const debug = useRef(!!onDebug).current;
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
${debug ? `<script>(function(){var p=function(o){try{window.ReactNativeWebView.postMessage(JSON.stringify(o))}catch(e){}};window.addEventListener('error',function(e){p({type:'jserror',msg:String(e.message||e.type)+' '+String((e.filename||(e.target&&(e.target.src||e.target.href))||'')).slice(-60)})},true);window.addEventListener('unhandledrejection',function(e){p({type:'jserror',msg:'rejection '+String(e.reason&&e.reason.message||e.reason).slice(0,120)})});var ce=console.error;console.error=function(){p({type:'console',msg:[].map.call(arguments,String).join(' ').slice(0,160)});ce.apply(console,arguments)};p({type:'page',msg:navigator.userAgent.slice(-60)+' origin '+location.origin})})();</script>` : ''}
<script src="${MAPLIBRE_JS}"></script></head><body><div id="m"></div>
<script>${RUNTIME}
var emit=function(e){window.ReactNativeWebView.postMessage(JSON.stringify(e))};
window.__map=createDetourMap(maplibregl,document.getElementById('m'),emit,${JSON.stringify(initial.current)});
window.__update=function(p){window.__map.update(p)};
${debug ? "setInterval(function(){try{emit(Object.assign({type:'stat'},window.__map.stats()))}catch(e){emit({type:'jserror',msg:'stats '+e.message})}},3000);" : ''}
</script></body></html>`, []);

  const json = JSON.stringify(full);
  useEffect(() => {
    if (ready) ref.current?.injectJavaScript(`window.__update(${json});true;`);
  }, [json, ready]);

  // Fallback for map tiles: when the web view cannot fetch a tile itself, the map asks the app, which downloads it
  // with the phone's own networking (the same path that loads photos and weather) and hands it back as base64.
  // Only OpenFreeMap tile addresses are fetched; anything else is refused.
  const fetchForMap = async (id: number, url: string) => {
    const t0 = Date.now();
    const reply = (b64: string, err?: string) => {
      onDebug?.({ type: 'appfetch', msg: `${url.replace('https://tiles.openfreemap.org/', '').slice(-34)} ${err ? 'ERR ' + err : Math.round(b64.length * 0.75 / 1024) + 'KB'} ${Date.now() - t0}ms` });
      return ref.current?.injectJavaScript(`window.__dlFetchDone&&window.__dlFetchDone(${Number(id)},${JSON.stringify(b64)},${err ? JSON.stringify(err) : 'null'});true;`);
    };
    if (typeof url !== 'string' || !url.startsWith('https://tiles.openfreemap.org/')) { reply('', 'refused'); return; }
    const toB64 = (buf: ArrayBuffer) => {
      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)));
      return btoa(bin);
    };
    // Expo's native fetch (URLSession on iOS) first: it reports the real iOS network error. React Native's fetch is the backup.
    let first = '';
    for (const [name, f] of [['native', expoFetch as unknown as typeof fetch], ['rn', fetch]] as const) {
      try {
        const r = await f(url);
        if (!r.ok) { reply('', `HTTP ${r.status}`); return; }
        reply(toB64(await r.arrayBuffer()));
        return;
      } catch (e: any) {
        const m = `${name} ${String(e?.message ?? e).slice(0, 60)}`;
        if (!first) first = m; else { reply('', `${first}; ${m}`); return; }
      }
    }
  };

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
            onDebug?.(m);
            if (m.type === 'ready') setReady(true);
            if (m.type === 'idle') setDrawn(true);
            if (m.type === 'maperror') { if (m.hard) setHard(m.msg); else setProblem(`Map: ${m.msg}`); }
            if (m.type === 'fetch') fetchForMap(m.id, m.url);
            if (m.type === 'marker') onMarkerPress?.(m.id);
            if (m.type === 'mapclick') onMapPress?.();
          } catch {}
        }}
        javaScriptEnabled
        scrollEnabled={false}
        setSupportMultipleWindows={false}
        onError={(e: any) => setProblem(`Web view: ${e?.nativeEvent?.description ?? 'the map page could not load.'}`)}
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
