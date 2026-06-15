import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useVoiceResults } from '../context/VoiceResultsContext';
import { transportAPI } from '../services/api';
import { speak } from '../services/voice';
import { getCurrentCoords } from '../utils/geolocation';

const formatLabel = (key) =>
  key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()).trim();

const pick = (obj, ...keys) => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k];
  }
  return undefined;
};

const MODE_ICON = { BUS: '🚌', METRO: '🚇', TRAIN: '🚆', AUTO: '🛺' };

export default function Transport() {
  const { role } = useAuth();
  const voiceResults = useVoiceResults();

  const [station, setStation] = useState('');
  const [arrivals, setArrivals] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [safeStops, setSafeStops] = useState(null);
  const [loading, setLoading] = useState(false);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [safeStopsLoading, setSafeStopsLoading] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const consumedArrivals = useRef(false);
  const consumedSafeStops = useRef(false);

  // Pick up voice-triggered arrivals
  useEffect(() => {
    const ar = voiceResults?.arrivalsResult;
    if (ar && !consumedArrivals.current) {
      consumedArrivals.current = true;
      setStation(ar.station || '');
      setArrivals(ar.arrivals || []);
      setSearched(true);
      const count = Array.isArray(ar.arrivals) ? ar.arrivals.length : 0;
      speak(count > 0
        ? `${count} arrival${count === 1 ? '' : 's'} found for ${ar.station}.`
        : `No arrivals found for ${ar.station}.`);
      if (ar.station) {
        transportAPI.getAlerts(ar.station).then(setAlerts).catch(() => {});
      }
    }
  }, [voiceResults]);

  // Pick up voice-triggered safe stops
  useEffect(() => {
    const ss = voiceResults?.safeStopsResult;
    if (ss && !consumedSafeStops.current) {
      consumedSafeStops.current = true;
      setSafeStops(ss || []);
      const count = Array.isArray(ss) ? ss.length : 0;
      speak(`${count} safe stop${count === 1 ? '' : 's'} found nearby.`);
    }
  }, [voiceResults]);

  // Women-safety / physical users get safe stops loaded automatically
  useEffect(() => {
    if ((role === 'WOMEN_SAFETY' || role === 'PHYSICAL') && safeStops === null && !consumedSafeStops.current) {
      handleSafeStops(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const handleArrivals = async (e) => {
    e?.preventDefault();
    if (!station.trim()) {
      setError('Please enter a station name.');
      return;
    }
    setError('');
    setLoading(true);
    setSearched(true);
    if (voiceResults?.setArrivalsResult) voiceResults.setArrivalsResult(null);
    try {
      const res = await transportAPI.getArrivals(station);
      setArrivals(res || []);
      const count = Array.isArray(res) ? res.length : 0;
      speak(count > 0
        ? `${count} arrival${count === 1 ? '' : 's'} found for ${station}.`
        : `No arrivals found for ${station}.`);
    } catch (err) {
      setError(err.message || 'Could not fetch arrivals.');
      speak('Could not fetch arrival times.');
    } finally {
      setLoading(false);
    }

    setAlertsLoading(true);
    try {
      const a = await transportAPI.getAlerts(station);
      setAlerts(a || []);
    } catch {
      setAlerts(null);
    } finally {
      setAlertsLoading(false);
    }
  };

  const handleSafeStops = async (silent = false) => {
    setSafeStopsLoading(true);
    setLocationDenied(false);
    if (voiceResults?.setSafeStopsResult) voiceResults.setSafeStopsResult(null);
    try {
      const coords = await getCurrentCoords();
      if (!coords) setLocationDenied(true);
      const res = await transportAPI.getSafeStops(coords?.latitude, coords?.longitude);
      setSafeStops(res || []);
      if (!silent) {
        const count = Array.isArray(res) ? res.length : 0;
        speak(coords
          ? `${count} safe stop${count === 1 ? '' : 's'} found near your current location.`
          : `${count} safe stop${count === 1 ? '' : 's'} found. Enable location for distance from you.`);
      }
    } catch (err) {
      if (!silent) speak('Could not fetch safe stops.');
    } finally {
      setSafeStopsLoading(false);
    }
  };

  const inputStyle = { width: '100%', padding: '14px 16px', border: '1px solid #ddd', borderRadius: 12, fontSize: 15, outline: 'none', boxSizing: 'border-box' };
  const cardStyle = { background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: '20px 24px' };

  return (
    <div style={{ minHeight: '100vh', background: '#f9f9f9', padding: '48px 24px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>🚌 Live Transport</h1>
        <p style={{ fontSize: 14, color: '#666', marginBottom: 28 }}>
          Real-time arrivals, stop alerts and safe stations.{' '}
          <span style={{ color: '#999' }}>💡 Try saying "show arrivals at Central" or "show safe stops"</span>
        </p>

        {/* Arrivals search */}
        <form onSubmit={handleArrivals} style={{ ...cardStyle, marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label htmlFor="station-input" style={{ fontSize: 13, fontWeight: 600, color: '#333', display: 'block', marginBottom: 6 }}>Station</label>
            <input
              id="station-input"
              type="text"
              placeholder="e.g. Central Station"
              value={station}
              onChange={e => setStation(e.target.value)}
              style={inputStyle}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            style={{ background: '#E07A30', color: '#fff', border: 'none', padding: '14px 32px', borderRadius: 32, fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Loading…' : 'Get Arrivals'}
          </button>
        </form>

        {error && (
          <div role="alert" style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
            ⚠️ {error}
          </div>
        )}

        {/* Arrivals results */}
        {searched && !loading && arrivals && arrivals.length === 0 && (
          <div style={{ textAlign: 'center', padding: '24px 0', color: '#999', marginBottom: 24 }}>
            No upcoming arrivals found for "{station}".
          </div>
        )}

        {arrivals && arrivals.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#333', marginBottom: 12 }}>
              Arrivals at {station}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {arrivals.map((a, i) => {
                const mode = (pick(a, 'mode', 'transportMode', 'type') || '').toString().toUpperCase();
                const routeNumber = pick(a, 'routeNumber', 'busNumber', 'lineNumber', 'routeName', 'name');
                const destination = pick(a, 'destination', 'to', 'headsign');
                const eta = pick(a, 'etaMinutes', 'eta', 'arrivalInMinutes', 'minutesAway');
                const arrivalTime = pick(a, 'arrivalTime', 'time');
                const accessible = pick(a, 'wheelchairAccessible', 'accessible');

                const knownKeys = new Set(['mode', 'transportMode', 'type', 'routeNumber', 'busNumber', 'lineNumber', 'routeName', 'name',
                  'destination', 'to', 'headsign', 'etaMinutes', 'eta', 'arrivalInMinutes', 'minutesAway', 'arrivalTime', 'time',
                  'wheelchairAccessible', 'accessible', 'stationName', 'station']);
                const extras = Object.entries(a || {}).filter(([k, v]) => !knownKeys.has(k) && v !== null && typeof v !== 'object');

                return (
                  <div key={i} style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 26 }}>{MODE_ICON[mode] || '🚏'}</span>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>
                          {mode || 'Service'}{routeNumber ? ` · ${routeNumber}` : ''}
                          {destination ? ` → ${destination}` : ''}
                        </div>
                        {extras.length > 0 && (
                          <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>
                            {extras.map(([k, v]) => `${formatLabel(k)}: ${v}`).join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {accessible === true && (
                        <span style={{ fontSize: 11, background: '#fffbeb', color: '#d97706', padding: '4px 10px', borderRadius: 10, fontWeight: 600 }}>♿</span>
                      )}
                      {eta !== undefined && (
                        <span style={{ fontSize: 18, fontWeight: 700, color: '#E07A30' }}>{eta} min</span>
                      )}
                      {eta === undefined && arrivalTime && (
                        <span style={{ fontSize: 15, fontWeight: 700, color: '#E07A30' }}>{arrivalTime}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Stop alerts */}
        {(alertsLoading || (alerts && alerts.length > 0)) && (
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#333', marginBottom: 12 }}>🔔 Stop Alerts</h2>
            {alertsLoading && <p style={{ fontSize: 13, color: '#999' }}>Loading alerts…</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {alerts?.map((a, i) => {
                const message = pick(a, 'message', 'description', 'text');
                const severity = (pick(a, 'severity', 'level', 'type') || 'info').toString().toLowerCase();
                const sevColor = severity.includes('high') || severity.includes('severe') || severity.includes('critical')
                  ? '#dc2626' : severity.includes('medium') || severity.includes('warn')
                  ? '#d97706' : '#0891b2';
                return (
                  <div key={i} style={{ ...cardStyle, borderLeft: `4px solid ${sevColor}`, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 18 }}>⚠️</span>
                    <div>
                      <div style={{ fontSize: 14, color: '#333' }}>{message || 'Service alert'}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Safe stops */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#333' }}>📍 Safe Stops Near You</h2>
            <button
              onClick={() => handleSafeStops(false)}
              disabled={safeStopsLoading}
              style={{ background: '#fdf2f8', color: '#db2777', border: '1px solid #db277744', padding: '8px 18px', borderRadius: 20, fontSize: 13, cursor: safeStopsLoading ? 'not-allowed' : 'pointer', fontWeight: 600 }}
            >
              {safeStopsLoading ? 'Loading…' : 'Find Safe Stops'}
            </button>
          </div>

          {locationDenied && (
            <p style={{ fontSize: 12, color: '#d97706', marginBottom: 12 }}>
              ⚠️ Location access wasn't available, so stops aren't sorted by distance. Allow location access in your browser and try again for results sorted nearest-first.
            </p>
          )}

          {safeStops && safeStops.length === 0 && (
            <p style={{ fontSize: 13, color: '#999' }}>No safe stops found nearby.</p>
          )}

          {safeStops && safeStops.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {safeStops.map((s, i) => {
                const name = pick(s, 'name', 'stationName');
                const address = pick(s, 'address', 'location');
                const lift = pick(s, 'liftAvailable', 'hasLift', 'liftStatus');
                const ramp = pick(s, 'rampAvailable', 'hasRamp', 'rampStatus');
                const cctv = pick(s, 'cctv', 'hasCctv', 'cctvAvailable');
                const lighting = pick(s, 'lighting', 'wellLit', 'isWellLit');
                const safeZone = pick(s, 'safeZone', 'isSafeZone');
                const distanceKm = pick(s, 'distanceKm', 'distance');

                return (
                  <div key={i} style={cardStyle}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>📍 {name || `Stop ${i + 1}`}</div>
                      {distanceKm !== undefined && (
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#db2777', background: '#fdf2f8', padding: '3px 10px', borderRadius: 10, whiteSpace: 'nowrap' }}>
                          {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}
                        </span>
                      )}
                    </div>
                    {address && <div style={{ fontSize: 12, color: '#888', marginBottom: 10 }}>{address}</div>}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {lift === true && <span style={{ fontSize: 11, background: '#fffbeb', color: '#d97706', padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>🛗 Lift</span>}
                      {ramp === true && <span style={{ fontSize: 11, background: '#fffbeb', color: '#d97706', padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>♿ Ramp</span>}
                      {cctv === true && <span style={{ fontSize: 11, background: '#fdf2f8', color: '#db2777', padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>📷 CCTV</span>}
                      {lighting === true && <span style={{ fontSize: 11, background: '#fdf2f8', color: '#db2777', padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>💡 Well-lit</span>}
                      {safeZone === true && <span style={{ fontSize: 11, background: '#ecfdf5', color: '#059669', padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>✅ Safe zone</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
