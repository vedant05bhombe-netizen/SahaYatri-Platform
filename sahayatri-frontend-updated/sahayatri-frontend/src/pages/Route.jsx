import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useVoiceResults } from '../context/VoiceResultsContext';
import { routeAPI } from '../services/api';
import { speak } from '../services/voice';

/* ─── Leaflet lazy-load helper ─────────────────────────────────────────────
   Leaflet accesses `window` on import, so we load it dynamically to avoid
   SSR / bundler issues. Call once; subsequent calls return the cached promise.
─────────────────────────────────────────────────────────────────────────── */
let _leafletPromise = null;
function loadLeaflet() {
  if (_leafletPromise) return _leafletPromise;
  _leafletPromise = new Promise((resolve, reject) => {
    // CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    // JS
    if (window.L) { resolve(window.L); return; }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => resolve(window.L);
    script.onerror = reject;
    document.head.appendChild(script);
  });
  return _leafletPromise;
}

/* ─── Nominatim geocode ─────────────────────────────────────────────────── */
async function geocode(query) {
  if (!query.trim()) return null;
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  const data = await res.json();
  if (!data.length) return null;
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), label: data[0].display_name };
}

/* ─── Constants ─────────────────────────────────────────────────────────── */
const MODE_ICON = {
  BUS: '🚌', METRO: '🚇', TRAIN: '🚆', AUTO: '🛺',
  WALK: '🚶', CAB: '🚕', RICKSHAW: '🛺',
};

const formatLabel = (key) =>
  key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()).trim();

const pick = (obj, ...keys) => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k];
  }
  return undefined;
};

/* ─── Custom marker SVG factory ─────────────────────────────────────────── */
function makeIcon(L, color) {
  return L.divIcon({
    className: '',
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40">
      <path d="M14 0C6.268 0 0 6.268 0 14c0 9.333 14 26 14 26S28 23.333 28 14C28 6.268 21.732 0 14 0z"
        fill="${color}" stroke="#fff" stroke-width="2"/>
      <circle cx="14" cy="14" r="5" fill="#fff"/>
    </svg>`,
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -40],
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   Map component — mounts once, exposes imperative API via ref
═══════════════════════════════════════════════════════════════════════════ */
function RouteMap({ mapRef }) {
  const containerRef = useRef(null);

  useEffect(() => {
    let map, fromMarker, toMarker, routeLine;

    loadLeaflet().then((L) => {
      if (!containerRef.current || mapRef.current) return;

      map = L.map(containerRef.current, { zoomControl: true }).setView([20.5937, 78.9629], 5);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const fromIcon = makeIcon(L, '#E07A30');
      const toIcon   = makeIcon(L, '#2563EB');

      /* Public imperative API exposed to parent */
      mapRef.current = {
        setFrom(latlng, label) {
          if (fromMarker) map.removeLayer(fromMarker);
          fromMarker = L.marker([latlng.lat, latlng.lng], { icon: fromIcon })
            .addTo(map)
            .bindPopup(`<b>From:</b> ${label}`);
          drawLine();
          fitBoth();
        },
        setTo(latlng, label) {
          if (toMarker) map.removeLayer(toMarker);
          toMarker = L.marker([latlng.lat, latlng.lng], { icon: toIcon })
            .addTo(map)
            .bindPopup(`<b>To:</b> ${label}`);
          drawLine();
          fitBoth();
        },
        clear() {
          if (fromMarker) { map.removeLayer(fromMarker); fromMarker = null; }
          if (toMarker)   { map.removeLayer(toMarker);   toMarker   = null; }
          if (routeLine)  { map.removeLayer(routeLine);  routeLine  = null; }
          map.setView([20.5937, 78.9629], 5);
        },
        invalidate() {
          setTimeout(() => map.invalidateSize(), 100);
        },
      };

      function drawLine() {
        if (routeLine) map.removeLayer(routeLine);
        if (!fromMarker || !toMarker) return;
        routeLine = L.polyline(
          [fromMarker.getLatLng(), toMarker.getLatLng()],
          { color: '#E07A30', weight: 3, dashArray: '8 6', opacity: 0.85 }
        ).addTo(map);
      }

      function fitBoth() {
        if (fromMarker && toMarker) {
          map.fitBounds(
            L.latLngBounds([fromMarker.getLatLng(), toMarker.getLatLng()]),
            { padding: [60, 60] }
          );
        } else if (fromMarker) {
          map.setView(fromMarker.getLatLng(), 13);
        } else if (toMarker) {
          map.setView(toMarker.getLatLng(), 13);
        }
      }
    });

    return () => {
      if (map) { map.remove(); mapRef.current = null; }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: 380,
        borderRadius: 16,
        overflow: 'hidden',
        border: '0.5px solid #e5e5e5',
        background: '#e8e8e8',
        marginBottom: 24,
        position: 'relative',
      }}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Main Page
═══════════════════════════════════════════════════════════════════════════ */
export default function RoutePage() {
  const { role } = useAuth();
  const voiceResults = useVoiceResults();

  const [source, setSource]           = useState('');
  const [destination, setDestination] = useState('');
  const [results, setResults]         = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');
  const [searched, setSearched]       = useState(false);
  const [geoStatus, setGeoStatus]     = useState({ from: null, to: null }); // 'loading' | 'ok' | 'error' | null

  const consumedVoice = useRef(false);
  const mapRef        = useRef(null); // holds imperative map API
  const fromTimer     = useRef(null);
  const toTimer       = useRef(null);

  /* ── Voice results ─────────────────────────────────────────────────── */
  useEffect(() => {
    const vr = voiceResults?.routeResult;
    if (vr && !consumedVoice.current) {
      consumedVoice.current = true;
      setSource(vr.source || '');
      setDestination(vr.destination || '');
      setResults(vr.results || []);
      setSearched(true);
      const count = Array.isArray(vr.results) ? vr.results.length : 0;
      speak(count > 0
        ? `Found ${count} route${count === 1 ? '' : 's'} from ${vr.source} to ${vr.destination}.`
        : `No routes found from ${vr.source} to ${vr.destination}.`);
    }
  }, [voiceResults]);

  /* ── Geocode helpers ───────────────────────────────────────────────── */
  const geocodeField = useCallback(async (query, field) => {
    setGeoStatus(s => ({ ...s, [field]: 'loading' }));
    const result = await geocode(query);
    if (result && mapRef.current) {
      if (field === 'from') mapRef.current.setFrom(result, result.label);
      else                  mapRef.current.setTo(result, result.label);
      setGeoStatus(s => ({ ...s, [field]: 'ok' }));
    } else {
      setGeoStatus(s => ({ ...s, [field]: query ? 'error' : null }));
    }
  }, []);

  /* Debounced geocode on source change */
  const handleSourceChange = (val) => {
    setSource(val);
    clearTimeout(fromTimer.current);
    if (!val.trim()) {
      setGeoStatus(s => ({ ...s, from: null }));
      return;
    }
    fromTimer.current = setTimeout(() => geocodeField(val, 'from'), 800);
  };

  /* Debounced geocode on destination change */
  const handleDestinationChange = (val) => {
    setDestination(val);
    clearTimeout(toTimer.current);
    if (!val.trim()) {
      setGeoStatus(s => ({ ...s, to: null }));
      return;
    }
    toTimer.current = setTimeout(() => geocodeField(val, 'to'), 800);
  };

  /* ── Filters ───────────────────────────────────────────────────────── */
  const buildFilters = () => {
    const filters = {};
    if (role === 'PHYSICAL')      { filters.wheelchairAccessible = true; filters.stepFree = true; }
    if (role === 'WOMEN_SAFETY')  { filters.womenSafeMode = true; }
    return filters;
  };

  /* ── Search ────────────────────────────────────────────────────────── */
  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!source.trim() || !destination.trim()) {
      setError('Please enter both source and destination.');
      return;
    }
    setError('');
    setLoading(true);
    setSearched(true);
    try {
      const res = await routeAPI.search({ source, destination, ...buildFilters() });
      setResults(res || []);
      const count = Array.isArray(res) ? res.length : 0;
      speak(count > 0
        ? `Found ${count} route${count === 1 ? '' : 's'} from ${source} to ${destination}.`
        : `No routes found from ${source} to ${destination}. Try a different search.`);
      if (voiceResults?.setRouteResult) voiceResults.setRouteResult(null);
    } catch (err) {
      setError(err.message || 'Could not fetch routes. Please try again.');
      speak('Could not fetch routes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Cleanup timers ────────────────────────────────────────────────── */
  useEffect(() => () => { clearTimeout(fromTimer.current); clearTimeout(toTimer.current); }, []);

  /* ── Styles ────────────────────────────────────────────────────────── */
  const inputWrap = { position: 'relative' };

  const inputStyle = (status) => ({
    width: '100%',
    padding: '13px 40px 13px 14px',
    border: `1.5px solid ${status === 'ok' ? '#16a34a' : status === 'error' ? '#dc2626' : '#ddd'}`,
    borderRadius: 12,
    fontSize: 15,
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
    background: '#fff',
  });

  const statusIcon = (status) => {
    if (status === 'loading') return <span style={adornStyle}>⏳</span>;
    if (status === 'ok')      return <span style={{ ...adornStyle, color: '#16a34a' }}>✓</span>;
    if (status === 'error')   return <span style={{ ...adornStyle, color: '#dc2626' }}>!</span>;
    return null;
  };

  const adornStyle = {
    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
    fontSize: 14, pointerEvents: 'none', color: '#999',
  };

  const labelStyle = { fontSize: 13, fontWeight: 600, color: '#333', display: 'block', marginBottom: 6 };

  const accessibilityNote =
    role === 'PHYSICAL'     ? '♿ Showing wheelchair-accessible, step-free routes only.' :
    role === 'WOMEN_SAFETY' ? '🛡️ Showing women-safe routes with well-lit, monitored stops.' :
    null;

  /* ── Render ────────────────────────────────────────────────────────── */
  return (
    <div style={{ minHeight: '100vh', background: '#f9f9f9', padding: '48px 24px' }}>
      <div style={{ maxWidth: 860, margin: '0 auto' }}>

        {/* Header */}
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>🗺️ Route Planner</h1>
        <p style={{ fontSize: 14, color: '#666', marginBottom: 28 }}>
          Type a location — the map pins it instantly.{' '}
          <span style={{ color: '#999' }}>💡 Try saying "search route from X to Y"</span>
        </p>

        {/* Accessibility banner */}
        {accessibilityNote && (
          <div style={{ background: '#FDF3EB', border: '1px solid #f5c49a', borderRadius: 12, padding: '12px 18px', fontSize: 13, color: '#92400e', marginBottom: 20 }}>
            {accessibilityNote}
          </div>
        )}

        {/* ── Map ── */}
        <RouteMap mapRef={mapRef} />

        {/* Legend */}
        <div style={{ display: 'flex', gap: 20, marginBottom: 20, fontSize: 13, color: '#555' }}>
          <span><span style={{ color: '#E07A30', fontWeight: 700 }}>●</span> From</span>
          <span><span style={{ color: '#2563EB', fontWeight: 700 }}>●</span> To</span>
          <span style={{ color: '#aaa' }}>— dashed line = straight-line path</span>
        </div>

        {/* ── Search form ── */}
        <form
          onSubmit={handleSearch}
          style={{ background: '#fff', borderRadius: 16, padding: 24, border: '0.5px solid #e5e5e5', marginBottom: 28 }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>

            {/* From */}
            <div>
              <label htmlFor="route-source" style={labelStyle}>
                <span style={{ color: '#E07A30' }}>● </span>From
              </label>
              <div style={inputWrap}>
                <input
                  id="route-source"
                  type="text"
                  placeholder="e.g. Sitabuldi, Nagpur"
                  value={source}
                  onChange={e => handleSourceChange(e.target.value)}
                  style={inputStyle(geoStatus.from)}
                  autoComplete="off"
                />
                {statusIcon(geoStatus.from)}
              </div>
              {geoStatus.from === 'error' && (
                <p style={{ fontSize: 11, color: '#dc2626', margin: '4px 0 0' }}>
                  Location not found on map — route search still works.
                </p>
              )}
            </div>

            {/* To */}
            <div>
              <label htmlFor="route-destination" style={labelStyle}>
                <span style={{ color: '#2563EB' }}>● </span>To
              </label>
              <div style={inputWrap}>
                <input
                  id="route-destination"
                  type="text"
                  placeholder="e.g. Civil Lines, Nagpur"
                  value={destination}
                  onChange={e => handleDestinationChange(e.target.value)}
                  style={inputStyle(geoStatus.to)}
                  autoComplete="off"
                />
                {statusIcon(geoStatus.to)}
              </div>
              {geoStatus.to === 'error' && (
                <p style={{ fontSize: 11, color: '#dc2626', margin: '4px 0 0' }}>
                  Location not found on map — route search still works.
                </p>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              background: '#E07A30', color: '#fff', border: 'none',
              padding: '14px 36px', borderRadius: 32, fontSize: 15, fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
              transition: 'opacity 0.2s',
            }}
          >
            {loading ? 'Searching…' : 'Search Routes'}
          </button>
        </form>

        {/* ── Empty state ── */}
        {searched && !loading && results && results.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 0', color: '#999' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
            <p>No routes found. Try different locations.</p>
          </div>
        )}

        {/* ── Results ── */}
        {results && results.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#333' }}>
              {results.length} route{results.length === 1 ? '' : 's'} found
            </h2>

            {results.map((r, i) => {
              const mode      = (pick(r, 'mode', 'transportMode', 'type') || '').toString().toUpperCase();
              const duration  = pick(r, 'durationMinutes', 'duration', 'estimatedTime');
              const distance  = pick(r, 'distanceKm', 'distance');
              const fare      = pick(r, 'fare', 'cost', 'price');
              const wheelchair = pick(r, 'wheelchairAccessible', 'isWheelchairAccessible');
              const stepFree  = pick(r, 'stepFree', 'isStepFree');
              const womenSafe = pick(r, 'womenSafeMode', 'isWomenSafe', 'safe');
              const steps     = pick(r, 'steps', 'legs', 'segments');
              const from      = pick(r, 'source', 'from', 'origin') || source;
              const to        = pick(r, 'destination', 'to') || destination;
              const routeName = pick(r, 'routeName', 'name', 'routeNumber', 'busNumber');

              const knownKeys = new Set([
                'mode','transportMode','type','durationMinutes','duration','estimatedTime',
                'distanceKm','distance','fare','cost','price','wheelchairAccessible',
                'isWheelchairAccessible','stepFree','isStepFree','womenSafeMode','isWomenSafe',
                'safe','steps','legs','segments','source','from','origin','destination','to',
                'routeName','name','routeNumber','busNumber',
              ]);
              const extras = Object.entries(r || {}).filter(([k, v]) => !knownKeys.has(k) && v !== null && typeof v !== 'object');

              return (
                <div key={i} style={{ background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: '20px 24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 28 }}>{MODE_ICON[mode] || '🚏'}</span>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>
                          {routeName ? routeName : (mode || 'Route')}{from && to ? ` · ${from} → ${to}` : ''}
                        </div>
                        {mode && routeName && <div style={{ fontSize: 12, color: '#888' }}>{formatLabel(mode)}</div>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {wheelchair === true && (
                        <span style={{ fontSize: 11, background: '#fffbeb', color: '#d97706', padding: '4px 10px', borderRadius: 10, fontWeight: 600 }}>♿ Wheelchair OK</span>
                      )}
                      {stepFree === true && (
                        <span style={{ fontSize: 11, background: '#fffbeb', color: '#d97706', padding: '4px 10px', borderRadius: 10, fontWeight: 600 }}>🚶 Step-free</span>
                      )}
                      {womenSafe === true && (
                        <span style={{ fontSize: 11, background: '#fdf2f8', color: '#db2777', padding: '4px 10px', borderRadius: 10, fontWeight: 600 }}>🛡️ Women-safe</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 24, fontSize: 13, color: '#555', flexWrap: 'wrap' }}>
                    {duration  !== undefined && <span>⏱️ {duration} min</span>}
                    {distance  !== undefined && <span>📏 {distance} km</span>}
                    {fare      !== undefined && <span>💰 ₹{fare}</span>}
                  </div>

                  {Array.isArray(steps) && steps.length > 0 && (
                    <div style={{ marginTop: 14, borderTop: '0.5px solid #f0f0f0', paddingTop: 12 }}>
                      {steps.map((s, si) => {
                        const sMode        = (pick(s, 'mode', 'transportMode', 'type') || '').toString().toUpperCase();
                        const sFrom        = pick(s, 'from', 'source', 'startStation');
                        const sTo          = pick(s, 'to', 'destination', 'endStation');
                        const sDur         = pick(s, 'durationMinutes', 'duration');
                        const sInstruction = pick(s, 'instruction', 'description');
                        return (
                          <div key={si} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#555', padding: '4px 0' }}>
                            <span>{MODE_ICON[sMode] || '➡️'}</span>
                            <span>
                              {sInstruction || `${sFrom || ''}${sFrom && sTo ? ' → ' : ''}${sTo || ''}`}
                              {sDur !== undefined && <span style={{ color: '#999' }}> ({sDur} min)</span>}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {extras.length > 0 && (
                    <div style={{ marginTop: 12, display: 'flex', gap: 14, flexWrap: 'wrap', borderTop: '0.5px solid #f0f0f0', paddingTop: 10 }}>
                      {extras.map(([k, v]) => (
                        <span key={k} style={{ fontSize: 12, color: '#999' }}>{formatLabel(k)}: {String(v)}</span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}