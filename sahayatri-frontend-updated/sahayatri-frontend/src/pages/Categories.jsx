import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { accessibilityAPI } from '../services/api';
import { speak } from '../services/voice';

const ROLES = [
  { key: 'BLIND', label: 'Blind', icon: '👁️', color: '#7c3aed', bg: '#f5f3ff',
    features: ['Full voice navigation', 'Voice stop alerts', 'Voice route queries'],
    desc: 'Complete audio-first transit experience with voice commands for everything.' },
  { key: 'DEAF', label: 'Deaf', icon: '👂', color: '#0891b2', bg: '#ecfeff',
    features: ['Large text display', 'Vibration patterns', 'Flash alerts', 'Driver help card'],
    desc: 'Visual and tactile alerts replacing all audio cues.' },
  { key: 'MUTE', label: 'Mute', icon: '💬', color: '#059669', bg: '#ecfdf5',
    features: ['Quick comm cards', 'Type to display', 'Silent SOS'],
    desc: 'Pre-built communication cards and silent emergency system.' },
  { key: 'PHYSICAL', label: 'Physically Disabled', icon: '♿', color: '#d97706', bg: '#fffbeb',
    features: ['Wheelchair routes', 'Live lift status', 'Ramp info'],
    desc: 'Routes and stations filtered for full wheelchair accessibility.' },
  { key: 'WOMEN_SAFETY', label: 'Women Safety', icon: '🛡️', color: '#db2777', bg: '#fdf2f8',
    features: ['Solo travel mode', 'Shake to SOS', 'Route deviation alert', 'Safe stops'],
    desc: 'Extra safety layer for women travelling alone.' },
];

export default function Categories() {
  const { selectRole, user } = useAuth();
  const navigate = useNavigate();

  const handleSelect = async (roleKey) => {
    selectRole(roleKey);
    speak(`${roleKey.replace('_', ' ').toLowerCase()} mode activated. Loading your dashboard.`);
    try {
      await accessibilityAPI.getFeatures(roleKey);
    } catch { /* features loaded in dashboard */ }
    navigate('/dashboard');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f9f9f9', padding: '60px 48px' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 52 }}>
          <p style={{ fontSize: 11, letterSpacing: 3, color: '#E07A30', marginBottom: 12, textTransform: 'uppercase' }}>
            Personalise your experience
          </p>
          <h1 style={{ fontSize: 36, fontWeight: 700, marginBottom: 12 }}>
            Hi {user?.name || 'there'} 👋 Choose your mode
          </h1>
          <p style={{ fontSize: 15, color: '#666', maxWidth: 500, margin: '0 auto' }}>
            Select the accessibility mode that best fits your needs. You can change this anytime from your profile.
          </p>
          <p style={{ fontSize: 12, color: '#bbb', marginTop: 10 }}>
            💡 Say <em>"I am blind"</em> or <em>"I am deaf"</em> to select via voice
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {ROLES.map(r => (
            <div
              key={r.key}
              role="button"
              tabIndex={0}
              onClick={() => handleSelect(r.key)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelect(r.key); } }}
              style={{
                background: '#fff', border: `1px solid #eee`, borderRadius: 20,
                padding: '32px 28px', cursor: 'pointer', transition: 'all 0.2s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = r.color;
                e.currentTarget.style.boxShadow = `0 8px 32px ${r.color}22`;
                e.currentTarget.style.transform = 'translateY(-4px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = '#eee';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.transform = 'none';
              }}
            >
              <div style={{ width: 64, height: 64, borderRadius: 16, background: r.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, marginBottom: 20 }}>
                {r.icon}
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: '#1a1a1a' }}>{r.label}</h3>
              <p style={{ fontSize: 13, color: '#666', lineHeight: 1.7, marginBottom: 16 }}>{r.desc}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {r.features.map(f => (
                  <span key={f} style={{ fontSize: 11, background: r.bg, color: r.color, padding: '3px 10px', borderRadius: 10, fontWeight: 600 }}>
                    {f}
                  </span>
                ))}
              </div>
              <div style={{ marginTop: 20, color: r.color, fontSize: 13, fontWeight: 600 }}>
                Select →
              </div>
            </div>
          ))}

          {/* Common features card */}
          <div style={{ background: '#FDF3EB', border: '1px solid #f5c49a', borderRadius: 20, padding: '32px 28px' }}>
            <div style={{ fontSize: 32, marginBottom: 20 }}>⭐</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Common Features</h3>
            <p style={{ fontSize: 13, color: '#666', lineHeight: 1.7, marginBottom: 16 }}>Available to all users regardless of mode.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {['Route planner', 'Live arrivals', 'Stop alerts', 'Station maps', 'Ticket booking', 'Caregiver contact'].map(f => (
                <div key={f} style={{ fontSize: 13, color: '#555', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: '#E07A30' }}>✓</span> {f}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
