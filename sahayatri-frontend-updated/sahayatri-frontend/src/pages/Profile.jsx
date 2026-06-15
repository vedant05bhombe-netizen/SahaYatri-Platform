import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { speak } from '../services/voice';

const ROLE_META = {
  BLIND: { color: '#7c3aed', bg: '#f5f3ff', icon: '👁️', label: 'Blind' },
  DEAF: { color: '#0891b2', bg: '#ecfeff', icon: '👂', label: 'Deaf' },
  MUTE: { color: '#059669', bg: '#ecfdf5', icon: '💬', label: 'Mute' },
  PHYSICAL: { color: '#d97706', bg: '#fffbeb', icon: '♿', label: 'Physically Disabled' },
  WOMEN_SAFETY: { color: '#db2777', bg: '#fdf2f8', icon: '🛡️', label: 'Women Safety' },
};

const pick = (obj, ...keys) => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null && obj?.[k] !== '') return obj[k];
  }
  return undefined;
};

export default function Profile() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const meta = ROLE_META[role] || ROLE_META.BLIND;

  const name = pick(user, 'name', 'fullName');
  const email = pick(user, 'email');
  const phone = pick(user, 'phone', 'phoneNumber');
  const trustedContact = pick(user, 'trustedContact', 'emergencyContact');

  const fields = [
    { label: 'Name', value: name, icon: '👤' },
    { label: 'Email', value: email, icon: '📧' },
    { label: 'Phone', value: phone, icon: '📱' },
    { label: 'Trusted Contact', value: trustedContact, icon: '🤝' },
  ].filter(f => f.value);

  const handleLogout = () => {
    speak('Logging out. Goodbye!');
    logout();
    navigate('/');
  };

  const cardStyle = { background: '#fff', border: '0.5px solid #e5e5e5', borderRadius: 16, padding: '24px 28px' };

  return (
    <div style={{ minHeight: '100vh', background: '#f9f9f9', padding: '48px 24px' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 28 }}>👤 Your Profile</h1>

        {/* Identity card */}
        <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 }}>
          <div style={{
            width: 72, height: 72, borderRadius: '50%', background: meta.bg, color: meta.color,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, flexShrink: 0,
          }}>
            {meta.icon}
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{name || 'Traveller'}</div>
            <div style={{ fontSize: 13, color: '#888', marginTop: 4 }}>{email}</div>
            <span style={{
              display: 'inline-block', marginTop: 10, fontSize: 11, fontWeight: 600,
              color: meta.color, background: meta.bg, padding: '4px 12px', borderRadius: 12,
            }}>
              {meta.label} mode
            </span>
          </div>
        </div>

        {/* Details */}
        {fields.length > 0 && (
          <div style={{ ...cardStyle, marginBottom: 20 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: '#333', marginBottom: 16 }}>Account Details</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {fields.map(f => (
                <div key={f.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: '#888' }}>{f.icon} {f.label}</span>
                  <span style={{ color: '#333', fontWeight: 600 }}>{f.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: '#333', marginBottom: 4 }}>Settings</h2>

          <button
            onClick={() => navigate('/categories')}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: meta.bg, color: meta.color, border: `1px solid ${meta.color}33`,
              padding: '14px 18px', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}
          >
            <span>{meta.icon} Change Accessibility Mode</span>
            <span>→</span>
          </button>

          <button
            onClick={() => navigate('/sos')}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca',
              padding: '14px 18px', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}
          >
            <span>🚨 Emergency SOS</span>
            <span>→</span>
          </button>

          <button
            onClick={handleLogout}
            style={{
              background: 'transparent', color: '#555', border: '1px solid #ddd',
              padding: '14px 18px', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}
          >
            Logout
          </button>
        </div>

        <p style={{ fontSize: 12, color: '#bbb', textAlign: 'center', marginTop: 24 }}>
          💡 Say <em>"logout"</em> or <em>"go to dashboard"</em> for quick voice navigation
        </p>
      </div>
    </div>
  );
}
