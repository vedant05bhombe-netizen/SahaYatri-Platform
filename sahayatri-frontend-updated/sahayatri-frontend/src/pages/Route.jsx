import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useVoiceResults } from '../context/VoiceResultsContext';
import { routeAPI } from '../services/api';
import { speak } from '../services/voice';

const MODE_ICON = {
  BUS: '🚌', METRO: '🚇', TRAIN: '🚆', AUTO: '🛺', WALK: '🚶', CAB: '🚕', RICKSHAW: '🛺',
};

const formatLabel = (key) =>
  key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()).trim();

// Pull a value out of an object trying several possible key names
const pick = (obj, ...keys) => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k];
  }
  return undefined;
};

export default function RoutePage() {
  const { role } = useAuth();
  const voiceResults = useVoiceResults();

  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const consumedVoice = useRef(false);

  // Pick up results delivered via voice command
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

  const buildFilters = () => {
    const filters = {};
    if (role === 'PHYSICAL') {
      filters.wheelchairAccessible = true;
      filters.stepFree = true;
    }
    if (role === 'WOMEN_SAFETY') {
      filters.womenSafeMode = true;
    }
    return filters;
  };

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

  const inputStyle = { width: '100%', padding: '14px 16px', border: '1px solid #ddd', borderRadius: 12, fontSize: 15, outline: 'none', boxSizing: 'border-box' };
  const labelStyle = { fontSize: 13, fontWeight: 600, color: '#333', display: 'block', marginBottom: 6 };

  const accessibilityNote =
    role === 'PHYSICAL' ? '♿ Showing wheelchair-accessible, step-free routes only.' :
    role === 'WOMEN_SAFETY' ? '🛡️ Showing women-safe routes with well-lit, monitored stops.' :
    null;

  return (
    <div style={{ minHeight: '100vh', background: '#f9f9f9', padding: '48px 24px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>🗺️ Route Planner</h1>
        <p style={{ fontSize: 14, color: '#666', marginBottom: 28 }}>
          Find accessible routes between any two points.{' '}
          <span style={{ color: '#999' }}>💡 Try saying "search route from X to Y"</span>
        </p>

        {accessibilityNote && (
          <div style={{ background: '#FDF3EB', border: '1px solid #f5c49a', borderRadius: 12, padding: '12px 18px', fontSize: 13, color: '#92400e', marginBottom: 24 }}>
            {accessibilityNote}
          </div>
        )}

        <form onSubmit={handleSearch} style={{ background: '#fff', borderRadius: 16, padding: 24, border: '0.5px solid #e5e5e5', marginBottom: 28 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label htmlFor="route-source" style={labelStyle}>From</label>
              <input
                id="route-source"
                type="text"
                placeholder="e.g. Sitabuldi"
                value={source}
                onChange={e => setSource(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label htmlFor="route-destination" style={labelStyle}>To</label>
              <input
                id="route-destination"
                type="text"
                placeholder="e.g. Civil Lines"
                value={destination}
                onChange={e => setDestination(e.target.value)}
                style={inputStyle}
              />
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
            style={{ background: '#E07A30', color: '#fff', border: 'none', padding: '14px 36px', borderRadius: 32, fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Searching…' : 'Search Routes'}
          </button>
        </form>

        {/* Results */}
        {searched && !loading && results && results.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 0', color: '#999' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
            <p>No routes found. Try different locations.</p>
          </div>
        )}

        {results && results.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#333' }}>
              {results.length} route{results.length === 1 ? '' : 's'} found
            </h2>
            {results.map((r, i) => {
              const mode = (pick(r, 'mode', 'transportMode', 'type') || '').toString().toUpperCase();
              const duration = pick(r, 'durationMinutes', 'duration', 'estimatedTime');
              const distance = pick(r, 'distanceKm', 'distance');
              const fare = pick(r, 'fare', 'cost', 'price');
              const wheelchair = pick(r, 'wheelchairAccessible', 'isWheelchairAccessible');
              const stepFree = pick(r, 'stepFree', 'isStepFree');
              const womenSafe = pick(r, 'womenSafeMode', 'isWomenSafe', 'safe');
              const steps = pick(r, 'steps', 'legs', 'segments');
              const from = pick(r, 'source', 'from', 'origin') || source;
              const to = pick(r, 'destination', 'to') || destination;
              const routeName = pick(r, 'routeName', 'name', 'routeNumber', 'busNumber');

              // Collect any other fields not already shown, for a transparent "details" view
              const knownKeys = new Set(['mode', 'transportMode', 'type', 'durationMinutes', 'duration', 'estimatedTime',
                'distanceKm', 'distance', 'fare', 'cost', 'price', 'wheelchairAccessible', 'isWheelchairAccessible',
                'stepFree', 'isStepFree', 'womenSafeMode', 'isWomenSafe', 'safe', 'steps', 'legs', 'segments',
                'source', 'from', 'origin', 'destination', 'to', 'routeName', 'name', 'routeNumber', 'busNumber']);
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
                    {duration !== undefined && <span>⏱️ {duration} min</span>}
                    {distance !== undefined && <span>📏 {distance} km</span>}
                    {fare !== undefined && <span>💰 ₹{fare}</span>}
                  </div>

                  {Array.isArray(steps) && steps.length > 0 && (
                    <div style={{ marginTop: 14, borderTop: '0.5px solid #f0f0f0', paddingTop: 12 }}>
                      {steps.map((s, si) => {
                        const sMode = (pick(s, 'mode', 'transportMode', 'type') || '').toString().toUpperCase();
                        const sFrom = pick(s, 'from', 'source', 'startStation');
                        const sTo = pick(s, 'to', 'destination', 'endStation');
                        const sDur = pick(s, 'durationMinutes', 'duration');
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
