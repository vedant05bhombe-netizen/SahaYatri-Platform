import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { accessibilityAPI } from '../services/api';
import { speak } from '../services/voice';

const ROLE_META = {
  BLIND: { color: '#7c3aed', bg: '#f5f3ff', icon: '👁️',
    quickActions: [
      { label: 'Voice Route Search', icon: '🎤', cmd: 'search_route', hint: 'Say: "search route from X to Y"' },
      { label: 'Voice Stop Alert', icon: '🔔', hint: 'Say: "alert me at [stop name]"' },
      { label: 'Navigate Home', icon: '🏠', page: '/' },
    ]},
  DEAF: { color: '#0891b2', bg: '#ecfeff', icon: '👂',
    quickActions: [
      { label: 'Flash Alert Test', icon: '⚡', hint: 'Triggers full-screen flash' },
      { label: 'Show Help Card', icon: '📋', hint: 'Display driver help card' },
      { label: 'Live Arrivals', icon: '🚌', page: '/transport' },
    ]},
  MUTE: { color: '#059669', bg: '#ecfdf5', icon: '💬',
    quickActions: [
      { label: 'Communication Cards', icon: '🗂️', hint: 'Quick phrase cards' },
      { label: 'Type to Display', icon: '⌨️', hint: 'Type message for driver' },
      { label: 'Silent SOS', icon: '🚨', page: '/sos' },
    ]},
  PHYSICAL: { color: '#d97706', bg: '#fffbeb', icon: '♿',
    quickActions: [
      { label: 'Wheelchair Routes', icon: '🗺️', page: '/route' },
      { label: 'Lift Status', icon: '🛗', page: '/transport' },
      { label: 'Safe Stops', icon: '📍', page: '/transport' },
    ]},
  WOMEN_SAFETY: { color: '#db2777', bg: '#fdf2f8', icon: '🛡️',
    quickActions: [
      { label: 'Safe Stops Finder', icon: '📍', page: '/transport' },
      { label: 'Route Deviation Alert', icon: '⚠️', hint: 'Monitoring active' },
      { label: 'SOS Trigger', icon: '🚨', page: '/sos' },
    ]},
};

export default function Dashboard() {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [features, setFeatures] = useState(null);
  const [flash, setFlash] = useState(false);
  const [commCard, setCommCard] = useState(null);
  const [typeMsg, setTypeMsg] = useState('');

  const meta = ROLE_META[role] || ROLE_META.BLIND;

  useEffect(() => {
    if (role) {
      accessibilityAPI.getFeatures(role)
        .then(setFeatures)
        .catch(() => {});
      speak(`Dashboard loaded in ${role.replace('_', ' ').toLowerCase()} mode. ${
        role === 'BLIND' ? 'All features are voice controlled. Press space to give a command.' :
        role === 'DEAF' ? 'Visual and vibration alerts are active.' :
        role === 'MUTE' ? 'Communication cards are ready. Use type to display for driver communication.' :
        role === 'PHYSICAL' ? 'Wheelchair accessible routes are prioritised.' :
        'Solo travel safety mode is active.'
      }`);
    }
  }, [role]);

  const handleAction = (action) => {
    if (action.page) { navigate(action.page); return; }
    if (action.label === 'Flash Alert Test') {
      setFlash(true);
      setTimeout(() => setFlash(false), 1500);
    } else if (action.hint) {
      speak(action.hint);
    }
  };

  const COMM_CARDS = [
    'I need to get off at the next stop',
    'Please wait for me',
    'I need wheelchair assistance',
    'Is this the right bus?',
    'Can you help me find my seat?',
    'Thank you',
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f9f9f9' }}>
      {flash && (
        <div style={{ position: 'fixed', inset: 0, background: '#fff', zIndex: 9998, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: 48 }}>⚡ STOP ALERT ⚡</div>
        </div>
      )}

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '48px 32px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 6 }}>
              {meta.icon} Hello, {user?.name || 'Traveller'}
            </h1>
            <p style={{ fontSize: 14, color: '#666' }}>
              Mode: <span style={{ color: meta.color, fontWeight: 600 }}>{role?.replace('_', ' ')}</span>
              &nbsp;·&nbsp;{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          <button
            onClick={() => navigate('/categories')}
            style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.color}44`, padding: '8px 18px', borderRadius: 20, fontSize: 13, cursor: 'pointer', fontWeight: 600 }}
          >
            Switch Mode
          </button>
        </div>

        {/* Quick actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
          {meta.quickActions.map(a => (
            <button
              key={a.label}
              onClick={() => handleAction(a)}
              style={{ background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: '24px 20px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = meta.color; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e5e5'; e.currentTarget.style.transform = 'none'; }}
            >
              <div style={{ fontSize: 28, marginBottom: 10 }}>{a.icon}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a' }}>{a.label}</div>
              {a.hint && <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>{a.hint}</div>}
            </button>
          ))}
        </div>

        {/* Main nav cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 32 }}>
          <div
            onClick={() => navigate('/route')}
            role="button"
            tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter') navigate('/route'); }}
            style={{ background: meta.bg, border: `1px solid ${meta.color}33`, borderRadius: 16, padding: '28px 24px', cursor: 'pointer', transition: 'transform 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'none'}
          >
            <div style={{ fontSize: 32, marginBottom: 12 }}>🗺️</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: meta.color, marginBottom: 6 }}>Route Planner</h3>
            <p style={{ fontSize: 13, color: '#555' }}>
              {role === 'PHYSICAL' ? 'Wheelchair accessible routes only' :
               role === 'WOMEN_SAFETY' ? 'Safe, women-friendly routes' :
               'Find the best route from A to B'}
            </p>
          </div>
          <div
            onClick={() => navigate('/transport')}
            role="button"
            tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter') navigate('/transport'); }}
            style={{ background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: '28px 24px', cursor: 'pointer', transition: 'transform 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'none'}
          >
            <div style={{ fontSize: 32, marginBottom: 12 }}>🚌</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Live Transport</h3>
            <p style={{ fontSize: 13, color: '#555' }}>Arrivals, alerts, stations & safe stops</p>
          </div>
        </div>

        {/* Comm cards for MUTE */}
        {role === 'MUTE' && (
          <div style={{ background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: 28, marginBottom: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>💬 Communication Cards</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              {COMM_CARDS.map(c => (
                <button
                  key={c}
                  onClick={() => { setCommCard(c); speak(c); }}
                  style={{ background: commCard === c ? '#ecfdf5' : '#f9f9f9', border: commCard === c ? '2px solid #059669' : '1px solid #eee', borderRadius: 10, padding: '12px 14px', cursor: 'pointer', fontSize: 13, textAlign: 'left', color: '#333' }}
                >
                  {c}
                </button>
              ))}
            </div>
            {commCard && (
              <div style={{ background: '#059669', color: '#fff', padding: '16px 20px', borderRadius: 12, fontSize: 18, fontWeight: 700, textAlign: 'center' }}>
                📺 {commCard}
              </div>
            )}
            <div style={{ marginTop: 16 }}>
              <label htmlFor="type-msg" className="sr-only">Type a custom message for the driver</label>
              <input
                id="type-msg"
                value={typeMsg}
                onChange={e => setTypeMsg(e.target.value)}
                placeholder="Type custom message for driver…"
                style={{ width: '100%', padding: '12px 14px', border: '1px solid #ddd', borderRadius: 10, fontSize: 14, boxSizing: 'border-box' }}
              />
              {typeMsg && (
                <button
                  onClick={() => speak(typeMsg)}
                  style={{ marginTop: 8, background: '#059669', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 20, cursor: 'pointer', fontSize: 13 }}
                >
                  Display Message
                </button>
              )}
            </div>
          </div>
        )}

        {/* Features from API */}
        {features && (
          <div style={{ background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: 28, marginBottom: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Your Active Features</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {Object.entries(features).filter(([k]) => k !== 'role').map(([k, v]) => (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#555' }}>
                  <span style={{ color: v === true ? '#10b981' : '#e5e5e5', fontSize: 16 }}>
                    {v === true ? '✓' : v === false ? '✗' : '→'}
                  </span>
                  <span>{k.replace(/([A-Z])/g, ' $1').trim()}</span>
                  {typeof v === 'string' && <span style={{ color: '#888', fontSize: 12 }}>({v})</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SOS quick trigger */}
        <div
          onClick={() => navigate('/sos')}
          role="button"
          tabIndex={0}
          onKeyDown={e => { if (e.key === 'Enter') navigate('/sos'); }}
          style={{ background: '#1a1a2e', borderRadius: 16, padding: '24px 28px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 4 }}>🚨 Emergency SOS</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>
              {role === 'WOMEN_SAFETY' ? 'Shake phone or press here' : 'Tap or say "trigger SOS"'}
            </div>
          </div>
          <div style={{ background: '#E07A30', color: '#fff', padding: '10px 24px', borderRadius: 20, fontSize: 14, fontWeight: 600 }}>
            SOS →
          </div>
        </div>

        <p style={{ fontSize: 12, color: '#bbb', textAlign: 'center', marginTop: 24 }}>
          💡 Voice commands: <em>"search route from X to Y"</em> · <em>"show live arrivals at Central"</em> · <em>"trigger SOS"</em> · <em>"go to profile"</em>
        </p>
      </div>
    </div>
  );
}
