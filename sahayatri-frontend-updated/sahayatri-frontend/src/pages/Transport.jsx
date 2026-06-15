import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useVoiceResults } from '../context/VoiceResultsContext';
import { transportAPI } from '../services/api';
import { speak } from '../services/voice';
import { getCurrentCoords } from '../utils/geolocation';

/* ─── Helpers ───────────────────────────────────────────────────────────── */
const formatLabel = (key) =>
  key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()).trim();

const pick = (obj, ...keys) => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k];
  }
  return undefined;
};

const MODE_ICON = { BUS: '🚌', METRO: '🚇', TRAIN: '🚆', AUTO: '🛺', FLIGHT: '✈️' };

/* ─── Station code map ──────────────────────────────────────────────────── */
const CITY_TO_STATION = {
  mumbai: 'CSTM', delhi: 'NDLS', 'new delhi': 'NDLS', nagpur: 'NGP',
  pune: 'PUNE', bangalore: 'SBC', bengaluru: 'SBC', hyderabad: 'HYB',
  chennai: 'MAS', kolkata: 'KOAA', ahmedabad: 'ADI', jaipur: 'JP',
  surat: 'ST', lucknow: 'LKO', kanpur: 'CNB', bhopal: 'BPL',
  indore: 'INDB', patna: 'PNBE', varanasi: 'BSB', agra: 'AGC',
  amritsar: 'ASR', chandigarh: 'CDG', kochi: 'ERS', coimbatore: 'CBE',
  guwahati: 'GHY', bhubaneswar: 'BBS', visakhapatnam: 'VSKP',
  vijayawada: 'BZA', mysore: 'MYS', aurangabad: 'AWB', nashik: 'NK',
  thane: 'TNA', vadodara: 'BRC', rajkot: 'RJT', madurai: 'MDU',
};
const toStationCode = (city) =>
  CITY_TO_STATION[city.toLowerCase().trim()] || city.toUpperCase().trim().slice(0, 5);

/* ─── IATA map ──────────────────────────────────────────────────────────── */
const CITY_TO_IATA = {
  mumbai: 'BOM', delhi: 'DEL', 'new delhi': 'DEL', nagpur: 'NAG',
  pune: 'PNQ', bangalore: 'BLR', bengaluru: 'BLR', hyderabad: 'HYD',
  chennai: 'MAA', kolkata: 'CCU', ahmedabad: 'AMD', jaipur: 'JAI',
  goa: 'GOI', kochi: 'COK', coimbatore: 'CJB', guwahati: 'GAU',
  bhubaneswar: 'BBI', visakhapatnam: 'VTZ', varanasi: 'VNS',
  amritsar: 'ATQ', chandigarh: 'IXC', patna: 'PAT', ranchi: 'IXR',
  indore: 'IDR', bhopal: 'BHO', lucknow: 'LKO', surat: 'STV',
};
const toIATA = (city) =>
  CITY_TO_IATA[city.toLowerCase().trim()] || city.toUpperCase().trim().slice(0, 3);

const toSlug = (s) => s.trim().toLowerCase().replace(/\s+/g, '-');
const toMMT  = (s) => s.trim().toLowerCase().replace(/\s+/g, '');

/* ─── All booking links (pure redirects, zero API) ──────────────────────── */
function getLinks(from, to, date) {
  const fromCode = toStationCode(from);
  const toCode   = toStationCode(to);
  const [yyyy, mm, dd] = (date || new Date().toISOString().split('T')[0]).split('-');
  const irctcDate = `${dd}-${mm}-${yyyy}`;

  return {
    TRAIN: [
      {
        label: 'Search on IRCTC',
        icon: '🎫',
        color: '#1a56db',
        desc: 'Official booking — reserve seats',
        url: `https://www.irctc.co.in/nget/train-search?fromStation=${fromCode}&toStation=${toCode}&journeyDate=${irctcDate}&journeyQuota=GN`,
      },
      {
        label: 'Trains on NTES',
        icon: '🚆',
        color: '#15803d',
        desc: 'Official schedule & live status',
        url: `https://enquiry.indianrail.gov.in/mntes/q?opt=TR&subOpt=tbs&lc=${fromCode}&dc=${toCode}&jrnyDt=${irctcDate}`,
      },
      {
        label: 'ConfirmTkt',
        icon: '✅',
        color: '#7c3aed',
        desc: 'Waitlist prediction + booking',
        url: `https://www.confirmtkt.com/train-between-stations?from=${fromCode}&to=${toCode}`,
      },
      {
        label: 'Where Is My Train',
        icon: '📍',
        color: '#b45309',
        desc: 'Live train tracking',
        url: `https://wheresmytrain.in/`,
      },
    ],
    BUS: [
      {
        label: 'RedBus',
        icon: '🚌',
        color: '#d63b2f',
        desc: 'Largest bus booking platform',
        url: `https://www.redbus.in/bus-tickets/${toSlug(from)}-to-${toSlug(to)}`,
      },
      {
        label: 'AbhiBus',
        icon: '🚌',
        color: '#f97316',
        desc: 'Compare all bus operators',
        url: `https://www.abhibus.com/bus-tickets/${toSlug(from)}-to-${toSlug(to)}`,
      },
      {
        label: 'IntrCity SmartBus',
        icon: '🚌',
        color: '#0f766e',
        desc: 'Premium intercity buses',
        url: `https://www.intracity.in/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      },
    ],
    FLIGHT: [
      {
        label: 'MakeMyTrip',
        icon: '✈️',
        color: '#006ee6',
        desc: 'Flights + hotel combos',
        url: `https://www.makemytrip.com/flights/domestic/fly-${toMMT(from)}-to-${toMMT(to)}.html`,
      },
      {
        label: 'Skyscanner',
        icon: '✈️',
        color: '#00a0b0',
        desc: 'Compare all airlines',
        url: `https://www.skyscanner.co.in/transport/flights/${toIATA(from).toLowerCase()}/${toIATA(to).toLowerCase()}/`,
      },
      {
        label: 'EaseMyTrip',
        icon: '✈️',
        color: '#e11d48',
        desc: 'No convenience fee flights',
        url: `https://www.easemytrip.com/flights/${toSlug(from)}-to-${toSlug(to)}-flights.html`,
      },
      {
        label: 'IndiGo',
        icon: '✈️',
        color: '#1b2e7a',
        desc: 'Budget direct flights',
        url: `https://www.goindigo.in/flight-booking.html`,
      },
    ],
    METRO: [
      {
        label: 'Google Maps Transit',
        icon: '🗺️',
        color: '#34a853',
        desc: 'Best for any city metro',
        url: `https://www.google.com/maps/dir/${encodeURIComponent(from)}/${encodeURIComponent(to)}/@?travelmode=transit`,
      },
      {
        label: 'Delhi DMRC',
        icon: '🚇',
        color: '#c0392b',
        desc: 'Official Delhi Metro',
        url: 'https://www.delhimetrorail.com/',
      },
      {
        label: 'Mumbai Metro',
        icon: '🚇',
        color: '#2980b9',
        desc: 'Mumbai Metro lines',
        url: 'https://www.mmrcl.com/',
      },
      {
        label: 'Bangalore Metro',
        icon: '🚇',
        color: '#7b2d8b',
        desc: 'Namma Metro',
        url: 'https://english.bmrc.co.in/',
      },
    ],
    CAB: [
      {
        label: 'Ola',
        icon: '🚕',
        color: '#1a8917',
        desc: 'Rides across India',
        url: `https://book.olacabs.com/?pickup=${encodeURIComponent(from)}&drop=${encodeURIComponent(to)}`,
      },
      {
        label: 'Uber',
        icon: '🚕',
        color: '#000',
        desc: 'Reliable city rides',
        url: `https://m.uber.com/ul/?action=setPickup&pickup=${encodeURIComponent(from)}&dropoff=${encodeURIComponent(to)}`,
      },
      {
        label: 'Rapido',
        icon: '🛵',
        color: '#f59e0b',
        desc: 'Bikes & autos',
        url: 'https://rapido.bike/',
      },
      {
        label: 'InDrive',
        icon: '🚗',
        color: '#16a34a',
        desc: 'Negotiate your fare',
        url: 'https://indrive.com/en/cities/india/',
      },
    ],
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   Booking Panel
═══════════════════════════════════════════════════════════════════════════ */
function BookingPanel({ from, to }) {
  const [date, setDate]         = useState(() => new Date().toISOString().split('T')[0]);
  const [activeTab, setActiveTab] = useState('TRAIN');

  const links = getLinks(from, to, date);

  const tabs = [
    { key: 'TRAIN',  icon: '🚆', label: 'Train'  },
    { key: 'BUS',    icon: '🚌', label: 'Bus'    },
    { key: 'FLIGHT', icon: '✈️', label: 'Flight' },
    { key: 'METRO',  icon: '🚇', label: 'Metro'  },
    { key: 'CAB',    icon: '🚕', label: 'Cab'    },
  ];

  const pill = (active, onClick, children) => (
    <button
      onClick={onClick}
      style={{
        padding: '8px 18px', borderRadius: 20, fontSize: 13, fontWeight: 600,
        cursor: 'pointer', border: active ? 'none' : '1px solid #e5e5e5',
        background: active ? '#E07A30' : '#fff',
        color: active ? '#fff' : '#555',
        transition: 'all 0.15s',
      }}
    >
      {children}
    </button>
  );

  const currentLinks = links[activeTab] || [];

  return (
    <div style={{ background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: '20px 24px', marginBottom: 24 }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>🎫 Book a Ticket</h2>
          <p style={{ fontSize: 12, color: '#888', margin: '4px 0 0' }}>{from} → {to}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ fontSize: 12, color: '#555', fontWeight: 600 }}>Date</label>
          <input
            type="date"
            value={date}
            min={new Date().toISOString().split('T')[0]}
            onChange={e => setDate(e.target.value)}
            style={{ padding: '7px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: 13 }}
          />
        </div>
      </div>

      {/* Mode tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {tabs.map(t => pill(activeTab === t.key, () => setActiveTab(t.key), `${t.icon} ${t.label}`))}
      </div>

      {/* Link cards grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
        {currentLinks.map(({ url, label, icon, color, desc }) => (
          <a
            key={label}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex', flexDirection: 'column', gap: 6,
              padding: '14px 16px', borderRadius: 14, textDecoration: 'none',
              background: '#f9f9f9', border: `1.5px solid ${color}22`,
              transition: 'all 0.15s', cursor: 'pointer',
            }}
            onMouseOver={e => { e.currentTarget.style.background = color + '12'; e.currentTarget.style.borderColor = color + '66'; }}
            onMouseOut={e => { e.currentTarget.style.background = '#f9f9f9'; e.currentTarget.style.borderColor = color + '22'; }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 20 }}>{icon}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color }}>{label}</span>
              <span style={{ marginLeft: 'auto', fontSize: 12, color: '#aaa' }}>↗</span>
            </div>
            <span style={{ fontSize: 11, color: '#888' }}>{desc}</span>
          </a>
        ))}
      </div>

      <p style={{ fontSize: 11, color: '#bbb', marginTop: 14, marginBottom: 0 }}>
        Opens the provider's site in a new tab with your route pre-filled where supported.
      </p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Main Transport Page
═══════════════════════════════════════════════════════════════════════════ */
export default function Transport() {
  const { role } = useAuth();
  const voiceResults = useVoiceResults();

  const [station, setStation]             = useState('');
  const [arrivals, setArrivals]           = useState(null);
  const [alerts, setAlerts]               = useState(null);
  const [safeStops, setSafeStops]         = useState(null);
  const [loading, setLoading]             = useState(false);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [safeStopsLoading, setSafeStopsLoading] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [error, setError]                 = useState('');
  const [searched, setSearched]           = useState(false);

  const [bookFrom, setBookFrom]           = useState('');
  const [bookTo, setBookTo]               = useState('');
  const [showBooking, setShowBooking]     = useState(false);

  const consumedArrivals  = useRef(false);
  const consumedSafeStops = useRef(false);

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
      if (ar.station) transportAPI.getAlerts(ar.station).then(setAlerts).catch(() => {});
    }
  }, [voiceResults]);

  useEffect(() => {
    const ss = voiceResults?.safeStopsResult;
    if (ss && !consumedSafeStops.current) {
      consumedSafeStops.current = true;
      setSafeStops(ss || []);
      const count = Array.isArray(ss) ? ss.length : 0;
      speak(`${count} safe stop${count === 1 ? '' : 's'} found nearby.`);
    }
  }, [voiceResults]);

  useEffect(() => {
    if ((role === 'WOMEN_SAFETY' || role === 'PHYSICAL') && safeStops === null && !consumedSafeStops.current) {
      handleSafeStops(true);
    }
  }, [role]);

  const handleArrivals = async (e) => {
    e?.preventDefault();
    if (!station.trim()) { setError('Please enter a station name.'); return; }
    setError(''); setLoading(true); setSearched(true);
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
    } finally { setLoading(false); }

    setAlertsLoading(true);
    try { const a = await transportAPI.getAlerts(station); setAlerts(a || []); }
    catch { setAlerts(null); } finally { setAlertsLoading(false); }
  };

  const handleSafeStops = async (silent = false) => {
    setSafeStopsLoading(true); setLocationDenied(false);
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
          : `${count} safe stop${count === 1 ? '' : 's'} found.`);
      }
    } catch { if (!silent) speak('Could not fetch safe stops.'); }
    finally { setSafeStopsLoading(false); }
  };

  const inputStyle = {
    width: '100%', padding: '14px 16px', border: '1px solid #ddd',
    borderRadius: 12, fontSize: 15, outline: 'none', boxSizing: 'border-box',
  };
  const cardStyle = { background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: '20px 24px' };

  return (
    <div style={{ minHeight: '100vh', background: '#f9f9f9', padding: '48px 24px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>🚌 Live Transport</h1>
        <p style={{ fontSize: 14, color: '#666', marginBottom: 28 }}>
          Real-time arrivals, stop alerts, safe stations and ticket booking.{' '}
          <span style={{ color: '#999' }}>💡 Try saying "show arrivals at Central" or "show safe stops"</span>
        </p>

        {/* ── Ticket Booking ── */}
        <div style={{ ...cardStyle, marginBottom: 24, background: 'linear-gradient(135deg, #fff7f0 0%, #fff 100%)', borderColor: '#fddcbb' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: showBooking ? 16 : 0 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>🎫 Book a Ticket</h2>
              <p style={{ fontSize: 12, color: '#888', margin: '4px 0 0' }}>Train · Bus · Flight · Metro · Cab</p>
            </div>
            <button
              onClick={() => setShowBooking(v => !v)}
              style={{ background: '#E07A30', color: '#fff', border: 'none', padding: '9px 20px', borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
            >
              {showBooking ? 'Close ✕' : 'Open Booking ↓'}
            </button>
          </div>

          {showBooking && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#333', display: 'block', marginBottom: 5 }}>From</label>
                  <input type="text" placeholder="e.g. Nagpur" value={bookFrom} onChange={e => setBookFrom(e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#333', display: 'block', marginBottom: 5 }}>To</label>
                  <input type="text" placeholder="e.g. Delhi" value={bookTo} onChange={e => setBookTo(e.target.value)} style={inputStyle} />
                </div>
              </div>
              {bookFrom.trim() && bookTo.trim()
                ? <BookingPanel from={bookFrom.trim()} to={bookTo.trim()} />
                : <p style={{ fontSize: 13, color: '#999', textAlign: 'center', padding: '16px 0' }}>Enter both cities above to see options.</p>
              }
            </div>
          )}
        </div>

        {/* ── Arrivals search ── */}
        <form onSubmit={handleArrivals} style={{ ...cardStyle, marginBottom: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label htmlFor="station-input" style={{ fontSize: 13, fontWeight: 600, color: '#333', display: 'block', marginBottom: 6 }}>Station</label>
            <input id="station-input" type="text" placeholder="e.g. Central Station" value={station} onChange={e => setStation(e.target.value)} style={inputStyle} />
          </div>
          <button type="submit" disabled={loading} style={{ background: '#E07A30', color: '#fff', border: 'none', padding: '14px 32px', borderRadius: 32, fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Loading…' : 'Get Arrivals'}
          </button>
        </form>

        {error && (
          <div role="alert" style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>⚠️ {error}</div>
        )}

        {searched && !loading && arrivals && arrivals.length === 0 && (
          <div style={{ textAlign: 'center', padding: '24px 0', color: '#999', marginBottom: 24 }}>No upcoming arrivals found for "{station}".</div>
        )}

        {arrivals && arrivals.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#333', marginBottom: 12 }}>Arrivals at {station}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {arrivals.map((a, i) => {
                const mode        = (pick(a, 'mode', 'transportMode', 'type') || '').toString().toUpperCase();
                const routeNumber = pick(a, 'routeNumber', 'busNumber', 'lineNumber', 'routeName', 'name');
                const destination = pick(a, 'destination', 'to', 'headsign');
                const eta         = pick(a, 'etaMinutes', 'eta', 'arrivalInMinutes', 'minutesAway');
                const arrivalTime = pick(a, 'arrivalTime', 'time');
                const accessible  = pick(a, 'wheelchairAccessible', 'accessible');
                const knownKeys   = new Set(['mode','transportMode','type','routeNumber','busNumber','lineNumber','routeName','name','destination','to','headsign','etaMinutes','eta','arrivalInMinutes','minutesAway','arrivalTime','time','wheelchairAccessible','accessible','stationName','station']);
                const extras      = Object.entries(a || {}).filter(([k, v]) => !knownKeys.has(k) && v !== null && typeof v !== 'object');
                return (
                  <div key={i} style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 26 }}>{MODE_ICON[mode] || '🚏'}</span>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>{mode || 'Service'}{routeNumber ? ` · ${routeNumber}` : ''}{destination ? ` → ${destination}` : ''}</div>
                        {extras.length > 0 && <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>{extras.map(([k, v]) => `${formatLabel(k)}: ${v}`).join(' · ')}</div>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {accessible === true && <span style={{ fontSize: 11, background: '#fffbeb', color: '#d97706', padding: '4px 10px', borderRadius: 10, fontWeight: 600 }}>♿</span>}
                      {eta !== undefined && <span style={{ fontSize: 18, fontWeight: 700, color: '#E07A30' }}>{eta} min</span>}
                      {eta === undefined && arrivalTime && <span style={{ fontSize: 15, fontWeight: 700, color: '#E07A30' }}>{arrivalTime}</span>}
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
                const message  = pick(a, 'message', 'description', 'text');
                const severity = (pick(a, 'severity', 'level', 'type') || 'info').toString().toLowerCase();
                const sevColor = severity.includes('high') || severity.includes('severe') ? '#dc2626'
                  : severity.includes('medium') || severity.includes('warn') ? '#d97706' : '#0891b2';
                return (
                  <div key={i} style={{ ...cardStyle, borderLeft: `4px solid ${sevColor}`, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 18 }}>⚠️</span>
                    <div style={{ fontSize: 14, color: '#333' }}>{message || 'Service alert'}</div>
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
            <button onClick={() => handleSafeStops(false)} disabled={safeStopsLoading} style={{ background: '#fdf2f8', color: '#db2777', border: '1px solid #db277744', padding: '8px 18px', borderRadius: 20, fontSize: 13, cursor: safeStopsLoading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
              {safeStopsLoading ? 'Loading…' : 'Find Safe Stops'}
            </button>
          </div>

          {locationDenied && (
            <p style={{ fontSize: 12, color: '#d97706', marginBottom: 12 }}>⚠️ Location access wasn't available. Allow it in your browser for nearest-first results.</p>
          )}
          {safeStops && safeStops.length === 0 && <p style={{ fontSize: 13, color: '#999' }}>No safe stops found nearby.</p>}

          {safeStops && safeStops.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {safeStops.map((s, i) => {
                const name       = pick(s, 'name', 'stationName');
                const address    = pick(s, 'address', 'location');
                const lift       = pick(s, 'liftAvailable', 'hasLift', 'liftStatus');
                const ramp       = pick(s, 'rampAvailable', 'hasRamp', 'rampStatus');
                const cctv       = pick(s, 'cctv', 'hasCctv', 'cctvAvailable');
                const lighting   = pick(s, 'lighting', 'wellLit', 'isWellLit');
                const safeZone   = pick(s, 'safeZone', 'isSafeZone');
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
                      {lift     === true && <span style={{ fontSize: 11, background: '#fffbeb', color: '#d97706', padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>🛗 Lift</span>}
                      {ramp     === true && <span style={{ fontSize: 11, background: '#fffbeb', color: '#d97706', padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>♿ Ramp</span>}
                      {cctv     === true && <span style={{ fontSize: 11, background: '#fdf2f8', color: '#db2777', padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>📷 CCTV</span>}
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