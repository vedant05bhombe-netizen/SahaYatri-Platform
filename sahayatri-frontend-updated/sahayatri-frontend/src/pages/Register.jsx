import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { speak } from '../services/voice';

const ROLES = [
  { key: 'BLIND', label: 'Blind', icon: '👁️', desc: 'Voice navigation & alerts' },
  { key: 'DEAF', label: 'Deaf', icon: '👂', desc: 'Flash & vibration alerts' },
  { key: 'MUTE', label: 'Mute', icon: '💬', desc: 'Communication cards & silent SOS' },
  { key: 'PHYSICAL', label: 'Physically Disabled', icon: '♿', desc: 'Wheelchair routes & ramp info' },
  { key: 'WOMEN_SAFETY', label: 'Women Safety', icon: '🛡️', desc: 'Solo mode & shake SOS' },
];

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', trustedContact: '', role: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form.role) { setError('Please select your accessibility mode.'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.register(form);
      login(res.token, res.user || { email: form.email });
      speak('Registration successful! Welcome to Sahayatri.');
      navigate('/categories');
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const f = (key) => ({ value: form[key], onChange: e => setForm(p => ({ ...p, [key]: e.target.value })) });
  const inputStyle = { width: '100%', padding: '12px 14px', border: '1px solid #ddd', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' };
  const labelStyle = { fontSize: 13, fontWeight: 600, color: '#333', display: 'block', marginBottom: 6 };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FDF3EB', padding: '40px 16px' }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: '48px 40px', width: '100%', maxWidth: 520, boxShadow: '0 4px 40px rgba(0,0,0,0.08)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}><span style={{ color: '#E07A30' }}>S</span>ahayatri</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Create your account</h1>
          <p style={{ fontSize: 14, color: '#888' }}>Get accessible transit support today</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={labelStyle}>Full Name</label>
              <input type="text" required placeholder="Vedant Sharma" style={inputStyle} {...f('name')} />
            </div>
            <div>
              <label style={labelStyle}>Phone</label>
              <input type="tel" placeholder="+91 98765 43210" style={inputStyle} {...f('phone')} />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Email</label>
            <input type="email" required placeholder="you@example.com" style={inputStyle} {...f('email')} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Password</label>
            <input type="password" required placeholder="Min 8 characters" style={inputStyle} {...f('password')} />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={labelStyle}>Trusted Contact (for SOS alerts)</label>
            <input type="text" placeholder="Contact name or phone" style={inputStyle} {...f('trustedContact')} />
          </div>

          <fieldset style={{ marginBottom: 28, border: 'none', padding: 0 }}>
            <legend style={{ ...labelStyle, marginBottom: 12 }}>Select your accessibility mode</legend>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {ROLES.map(r => (
                <div
                  key={r.key}
                  role="radio"
                  aria-checked={form.role === r.key}
                  tabIndex={0}
                  onClick={() => setForm(p => ({ ...p, role: r.key }))}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setForm(p => ({ ...p, role: r.key })); } }}
                  style={{
                    border: form.role === r.key ? '2px solid #E07A30' : '1px solid #ddd',
                    borderRadius: 12, padding: '14px 16px', cursor: 'pointer',
                    background: form.role === r.key ? '#FDF3EB' : '#fff',
                    transition: 'all 0.2s',
                  }}
                >
                  <span style={{ fontSize: 20 }}>{r.icon}</span>
                  <div style={{ fontSize: 13, fontWeight: 600, marginTop: 6 }}>{r.label}</div>
                  <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{r.desc}</div>
                </div>
              ))}
            </div>
          </fieldset>

          {error && (
            <div role="alert" style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit" disabled={loading}
            style={{ width: '100%', background: '#E07A30', color: '#fff', border: 'none', padding: '14px', borderRadius: 32, fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 13, color: '#888', marginTop: 20 }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#E07A30', fontWeight: 600 }}>Login</Link>
        </p>
      </div>
    </div>
  );
}
