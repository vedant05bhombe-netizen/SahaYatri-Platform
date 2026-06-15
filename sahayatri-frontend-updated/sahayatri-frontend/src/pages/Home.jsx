import { useNavigate } from 'react-router-dom';
import { speak } from '../services/voice';
import { useEffect } from 'react';

const ROLES = [
  { key: 'BLIND', icon: '👁️', label: 'Blind', color: '#7c3aed', bg: '#f5f3ff',
    features: ['Full voice navigation', 'Voice stop alerts', 'Voice route queries'] },
  { key: 'DEAF', icon: '👂', label: 'Deaf', color: '#0891b2', bg: '#ecfeff',
    features: ['Large text live display', 'Vibration patterns', 'Full-screen flash alerts', 'Driver help card'] },
  { key: 'MUTE', icon: '💬', label: 'Mute', color: '#059669', bg: '#ecfdf5',
    features: ['Quick communication cards', 'Type to display', 'Silent SOS'] },
  { key: 'PHYSICAL', icon: '♿', label: 'Physically Disabled', color: '#d97706', bg: '#fffbeb',
    features: ['Accessibility filtered routes', 'Live lift & ramp status'] },
  { key: 'WOMEN_SAFETY', icon: '🛡️', label: 'Women Safety', color: '#db2777', bg: '#fdf2f8',
    features: ['Solo travel mode', 'Shake to SOS', 'Route deviation alert', 'Safe stop finder'] },
];

const COMMON = [
  { icon: '🗺️', label: 'Route Planner', desc: 'Accessible routes between any two points with smart filters.' },
  { icon: '🕐', label: 'Live Arrivals', desc: 'Real-time transport arrivals so you never miss your ride.' },
  { icon: '🔔', label: 'Stop Alerts', desc: 'Voice, vibration or flash alerts before your stop arrives.' },
  { icon: '📍', label: 'Station Maps', desc: 'Lift status, ramp info, and safe zone details per station.' },
  { icon: '🎫', label: 'Ticket Booking', desc: 'Accessible booking flow for every disability mode.' },
  { icon: '🤝', label: 'Caregiver Contact', desc: 'Trusted contacts alerted instantly during SOS events.' },
];

export default function Home() {
  const navigate = useNavigate();

  useEffect(() => {
    speak('Welcome to Sahayatri. Your accessible transit companion. Say "get started" or press the microphone to use voice commands.');
  }, []);

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>
      {/* HERO */}
      <section style={{
        display: 'flex', alignItems: 'center', background: '#FDF3EB',
        padding: '72px 48px', minHeight: 520, position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ flex: 1, zIndex: 2, maxWidth: 560 }}>
          <p style={{ fontSize: 11, letterSpacing: 3, color: '#888', marginBottom: 16, textTransform: 'uppercase' }}>
            Accessible Transit for Everyone
          </p>
          <h1 style={{ fontSize: 52, fontWeight: 700, lineHeight: 1.1, marginBottom: 20 }}>
            Your Journey,<br /><span style={{ color: '#E07A30' }}>Your Way</span>
          </h1>
          <p style={{ fontSize: 16, color: '#666', lineHeight: 1.8, marginBottom: 36, maxWidth: 420 }}>
            Sahayatri is India's first multi-disability transit platform — with voice control, SOS alerts, and accessibility features built for every traveller.
          </p>
          <div style={{ display: 'flex', gap: 16 }}>
            <button
              onClick={() => navigate('/register')}
              style={{ background: '#E07A30', color: '#fff', border: 'none', padding: '14px 36px', borderRadius: 32, fontSize: 15, fontWeight: 600, cursor: 'pointer' }}
            >
              Get Started Free
            </button>
            <button
              onClick={() => navigate('/login')}
              style={{ background: 'transparent', color: '#333', border: '1.5px solid #ccc', padding: '14px 32px', borderRadius: 32, fontSize: 15, cursor: 'pointer' }}
            >
              Login
            </button>
          </div>
          <p style={{ fontSize: 12, color: '#999', marginTop: 16 }}>
            💡 Try: <em>"go to register"</em> or <em>"I am blind"</em> via voice
          </p>
        </div>

        <div style={{
          position: 'absolute', right: 0, top: 0, bottom: 0, width: '46%',
          background: '#E07A30', borderRadius: '50% 0 0 50%',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 16, padding: 48,
        }}>
          <div style={{ color: '#fff', fontSize: 13, background: 'rgba(255,255,255,0.2)', padding: '8px 20px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.3)' }}>
            5 Accessibility Modes
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {ROLES.slice(0, 4).map(r => (
              <div key={r.key} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 16, textAlign: 'center', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div style={{ fontSize: 28 }}>{r.icon}</div>
                <div style={{ fontSize: 12, marginTop: 6 }}>{r.label}</div>
              </div>
            ))}
          </div>
          <div style={{ color: '#fff', fontSize: 13, background: 'rgba(255,255,255,0.2)', padding: '8px 20px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.3)' }}>
            🛡️ + Women Safety Mode
          </div>
        </div>
      </section>

      {/* STATS */}
      <div style={{ display: 'flex', borderBottom: '0.5px solid #eee', background: '#fff' }}>
        {[['5', 'Disability Modes'], ['6+', 'Core APIs'], ['24/7', 'SOS Support'], ['100%', 'Voice Controlled']].map(([n, l]) => (
          <div key={l} style={{ flex: 1, textAlign: 'center', padding: '28px 16px', borderRight: '0.5px solid #eee' }}>
            <div style={{ fontSize: 30, fontWeight: 700, color: '#E07A30' }}>{n}</div>
            <div style={{ fontSize: 13, color: '#888', marginTop: 4 }}>{l}</div>
          </div>
        ))}
      </div>

      {/* ROLES */}
      <section id="features" style={{ padding: '72px 48px', background: '#fff' }}>
        <p style={{ fontSize: 11, letterSpacing: 3, color: '#E07A30', marginBottom: 12, textTransform: 'uppercase' }}>Who We Serve</p>
        <h2 style={{ fontSize: 34, fontWeight: 700, marginBottom: 40 }}>Built for Every Kind of Traveller</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {ROLES.map(r => (
            <div key={r.key}
              onClick={() => navigate('/register')}
              style={{
                background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16,
                padding: '28px 24px', cursor: 'pointer', transition: 'all 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = r.color; e.currentTarget.style.transform = 'translateY(-3px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e5e5'; e.currentTarget.style.transform = 'none'; }}
            >
              <div style={{ width: 52, height: 52, borderRadius: 12, background: r.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, marginBottom: 16 }}>
                {r.icon}
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{r.label}</div>
              <ul style={{ paddingLeft: 18, margin: 0 }}>
                {r.features.map(f => (
                  <li key={f} style={{ fontSize: 13, color: '#666', lineHeight: 1.8 }}>{f}</li>
                ))}
              </ul>
              <div style={{ marginTop: 14, fontSize: 12, color: r.color, fontWeight: 600 }}>
                Select this mode →
              </div>
            </div>
          ))}
          <div style={{ background: '#FDF3EB', border: '1px solid #f5c49a', borderRadius: 16, padding: '28px 24px' }}>
            <div style={{ fontSize: 26, marginBottom: 16 }}>⭐</div>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>All Users</div>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              {['Route planner', 'Live arrivals', 'Stop alerts', 'Station maps', 'Ticket booking', 'Caregiver contact'].map(f => (
                <li key={f} style={{ fontSize: 13, color: '#666', lineHeight: 1.8 }}>{f}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* COMMON FEATURES */}
      <section style={{ padding: '72px 48px', background: '#f9f9f9' }}>
        <p style={{ fontSize: 11, letterSpacing: 3, color: '#E07A30', marginBottom: 12, textTransform: 'uppercase' }}>Platform Features</p>
        <h2 style={{ fontSize: 34, fontWeight: 700, marginBottom: 40 }}>Everything in One App</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {COMMON.map(c => (
            <div key={c.label} style={{ background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: 24 }}>
              <div style={{ fontSize: 32, marginBottom: 14 }}>{c.icon}</div>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>{c.label}</div>
              <div style={{ fontSize: 13, color: '#666', lineHeight: 1.7 }}>{c.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* SOS BANNER */}
      <div style={{ margin: '0 48px 72px', background: '#1a1a2e', borderRadius: 20, padding: '48px 52px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 24 }}>
        <div>
          <h2 style={{ fontSize: 28, fontWeight: 700, color: '#fff', marginBottom: 10 }}>Emergency? We've got you.</h2>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', maxWidth: 420, lineHeight: 1.7 }}>
            Trigger SOS by button, shake gesture, or saying <em style={{ color: '#E07A30' }}>"trigger SOS"</em>. Your location is sent to your trusted contact instantly.
          </p>
        </div>
        <button
          onClick={() => navigate('/sos')}
          style={{ background: '#E07A30', color: '#fff', border: 'none', padding: '16px 36px', borderRadius: 32, fontSize: 15, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
        >
          🚨 SOS Demo
        </button>
      </div>

      {/* FOOTER */}
      <footer style={{ background: '#f9f9f9', padding: '32px 48px', borderTop: '0.5px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}><span style={{ color: '#E07A30' }}>S</span>ahayatri</div>
        <div style={{ fontSize: 13, color: '#888' }}>Hackathon 2025 · Spring Boot + React · Voice Controlled</div>
      </footer>
    </div>
  );
}
