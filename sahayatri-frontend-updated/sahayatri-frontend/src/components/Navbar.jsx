import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_COLORS = {
  BLIND: '#7c3aed', DEAF: '#0891b2', MUTE: '#059669',
  PHYSICAL: '#d97706', WOMEN_SAFETY: '#db2777',
};

export default function Navbar({ onVoiceStart, voiceListening }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const navLinks = user
    ? [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Routes', to: '/route' },
        { label: 'Transport', to: '/transport' },
        { label: 'Profile', to: '/profile' },
      ]
    : [
        { label: 'Home', to: '/' },
        { label: 'Features', to: '/#features' },
      ];

  return (
    <nav style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '16px 48px', background: '#fff', borderBottom: '0.5px solid #e5e5e5',
      position: 'sticky', top: 0, zIndex: 200, flexWrap: 'wrap', gap: 12,
    }}>
      <div
        onClick={() => navigate(user ? '/dashboard' : '/')}
        role="link"
        tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter') navigate(user ? '/dashboard' : '/'); }}
        style={{ fontSize: 22, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
      >
        <span style={{ color: '#E07A30' }}>S</span>ahayatri
        {role && (
          <span style={{
            marginLeft: 10, fontSize: 11, background: ROLE_COLORS[role] || '#E07A30',
            color: '#fff', padding: '3px 10px', borderRadius: 20,
          }}>
            {role.replace('_', ' ')}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', gap: 28 }}>
        {navLinks.map(l => (
          <span
            key={l.to}
            role="link"
            tabIndex={0}
            onClick={() => navigate(l.to)}
            onKeyDown={e => { if (e.key === 'Enter') navigate(l.to); }}
            style={{
              fontSize: 14, cursor: 'pointer',
              color: pathname === l.to ? '#E07A30' : '#555',
              fontWeight: pathname === l.to ? 600 : 400,
            }}
          >
            {l.label}
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <button
          onClick={onVoiceStart}
          style={{
            background: voiceListening ? '#ef4444' : '#FDF3EB',
            color: voiceListening ? '#fff' : '#E07A30',
            border: '1px solid #E07A30', padding: '8px 16px',
            borderRadius: 20, fontSize: 13, cursor: 'pointer',
          }}
        >
          {voiceListening ? '🔴 Listening…' : '🎤 Voice'}
        </button>
        {user ? (
          <button
            onClick={() => { logout(); navigate('/'); }}
            style={{
              background: 'transparent', color: '#555', border: '0.5px solid #ddd',
              padding: '8px 18px', borderRadius: 20, fontSize: 13, cursor: 'pointer',
            }}
          >
            Logout
          </button>
        ) : (
          <>
            <button
              onClick={() => navigate('/login')}
              style={{
                background: 'transparent', color: '#555', border: '0.5px solid #ddd',
                padding: '8px 18px', borderRadius: 20, fontSize: 13, cursor: 'pointer',
              }}
            >
              Login
            </button>
            <button
              onClick={() => navigate('/register')}
              style={{
                background: '#E07A30', color: '#fff', border: 'none',
                padding: '8px 20px', borderRadius: 20, fontSize: 13, cursor: 'pointer',
              }}
            >
              Get Started
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
