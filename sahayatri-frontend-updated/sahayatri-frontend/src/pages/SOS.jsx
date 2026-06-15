import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { sosAPI } from '../services/api';
import { speak } from '../services/voice';

const formatLabel = (key) =>
  key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()).trim();

const pick = (obj, ...keys) => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k];
  }
  return undefined;
};

const SHAKE_THRESHOLD = 18; // m/s^2 delta to count as a shake

export default function SOS() {
  const { user, role } = useAuth();
  const [status, setStatus] = useState('idle'); // idle | locating | sending | sent | error
  const [response, setResponse] = useState(null);
  const [error, setError] = useState('');
  const [coords, setCoords] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const lastAccelRef = useRef({ x: 0, y: 0, z: 0 });
  const countdownTimerRef = useRef(null);

  const trigger = useCallback(async (extraMessage) => {
    setError('');
    setResponse(null);
    setStatus('locating');
    speak('Triggering S O S. Getting your location.');

    const sendRequest = (lat, lng) => {
      setStatus('sending');
      setCoords({ lat, lng });
      sosAPI.trigger({
        latitude: lat,
        longitude: lng,
        message: extraMessage || 'Emergency SOS triggered from Sahayatri app',
      })
        .then((res) => {
          setResponse(res);
          setStatus('sent');
          speak('S O S sent. Your trusted contact has been notified. Help is on the way.');
        })
        .catch((err) => {
          setError(err.message || 'Could not send SOS. Please try again or call emergency services directly.');
          setStatus('error');
          speak('Could not send S O S automatically. Please call your emergency contact directly.');
        });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => sendRequest(pos.coords.latitude, pos.coords.longitude),
        () => sendRequest(0, 0),
        { timeout: 8000 }
      );
    } else {
      sendRequest(0, 0);
    }
  }, []);

  // Shake-to-SOS for Women Safety mode
  useEffect(() => {
    if (role !== 'WOMEN_SAFETY') return;
    if (typeof window === 'undefined' || !window.DeviceMotionEvent) return;

    const handleMotion = (e) => {
      const { x, y, z } = e.accelerationIncludingGravity || {};
      if (x == null) return;
      const last = lastAccelRef.current;
      const delta = Math.abs(x - last.x) + Math.abs(y - last.y) + Math.abs(z - last.z);
      lastAccelRef.current = { x, y, z };
      if (delta > SHAKE_THRESHOLD && status === 'idle') {
        speak('Shake detected. Triggering emergency S O S.');
        trigger('Shake-triggered SOS (Women Safety mode)');
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [role, status, trigger]);

  // Voice-triggered SOS from elsewhere in the app lands here; speak instructions on mount
  useEffect(() => {
    speak(role === 'MUTE'
      ? 'S O S page. Press the large button to silently alert your trusted contact.'
      : 'S O S page. Press the large button or say trigger S O S to send an emergency alert with your location.');
  }, [role]);

  const cancelCountdown = () => {
    clearInterval(countdownTimerRef.current);
    setCountdown(null);
  };

  const startCountdown = () => {
    let n = 3;
    setCountdown(n);
    countdownTimerRef.current = setInterval(() => {
      n -= 1;
      if (n <= 0) {
        clearInterval(countdownTimerRef.current);
        setCountdown(null);
        trigger();
      } else {
        setCountdown(n);
      }
    }, 1000);
  };

  const colorMap = {
    idle: '#1a1a2e',
    locating: '#d97706',
    sending: '#8b5cf6',
    sent: '#10b981',
    error: '#dc2626',
  };

  const trustedContact = pick(user, 'trustedContact', 'emergencyContact');

  // Flatten response fields for display
  const respId = pick(response, 'id', 'sosId');
  const respStatus = pick(response, 'status');
  const respMessage = pick(response, 'message');
  const respTime = pick(response, 'timestamp', 'createdAt', 'time');
  const respContactNotified = pick(response, 'trustedContactNotified', 'contactNotified', 'notified');
  const knownRespKeys = new Set(['id', 'sosId', 'status', 'message', 'timestamp', 'createdAt', 'time',
    'trustedContactNotified', 'contactNotified', 'notified']);
  const respExtras = response ? Object.entries(response).filter(([k, v]) => !knownRespKeys.has(k) && v !== null && typeof v !== 'object') : [];

  return (
    <div style={{ minHeight: '100vh', background: '#fff5f5', padding: '48px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ maxWidth: 560, width: '100%', textAlign: 'center' }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>🚨 Emergency SOS</h1>
        <p style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>
          {role === 'WOMEN_SAFETY'
            ? 'Press the button, shake your phone, or say "trigger SOS" to alert your trusted contact instantly with your live location.'
            : role === 'MUTE'
            ? 'Press the button for a silent alert — no sound is played, your location is sent immediately.'
            : 'Press the button or say "trigger SOS" to send your live location to your trusted contact and emergency services.'}
        </p>
        {trustedContact && (
          <p style={{ fontSize: 13, color: '#999', marginBottom: 32 }}>
            Trusted contact on file: <strong style={{ color: '#555' }}>{trustedContact}</strong>
          </p>
        )}
        {!trustedContact && <div style={{ marginBottom: 32 }} />}

        {/* Big button */}
        <button
          onClick={() => {
            if (status === 'idle' && countdown === null) startCountdown();
          }}
          disabled={status !== 'idle' && status !== 'error'}
          aria-label="Trigger emergency SOS"
          style={{
            width: 220, height: 220, borderRadius: '50%',
            background: countdown !== null ? '#dc2626' : (colorMap[status] || '#1a1a2e'),
            color: '#fff', border: 'none', cursor: status === 'idle' || status === 'error' ? 'pointer' : 'not-allowed',
            fontSize: countdown !== null ? 64 : 22, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto', boxShadow: '0 10px 40px rgba(220,38,38,0.25)',
            transition: 'all 0.2s',
          }}
        >
          {countdown !== null ? countdown :
            status === 'idle' ? 'TRIGGER SOS' :
            status === 'locating' ? 'Locating…' :
            status === 'sending' ? 'Sending…' :
            status === 'sent' ? '✅ Sent' :
            'Tap to Retry'}
        </button>

        {countdown !== null && (
          <div style={{ marginTop: 20 }}>
            <button
              onClick={cancelCountdown}
              style={{ background: 'transparent', border: '1px solid #ccc', color: '#555', padding: '10px 28px', borderRadius: 24, fontSize: 14, cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        )}

        {coords && (
          <p style={{ fontSize: 12, color: '#aaa', marginTop: 20 }}>
            📍 Location sent: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
          </p>
        )}

        {error && (
          <div role="alert" style={{ background: '#fef2f2', color: '#dc2626', padding: '12px 18px', borderRadius: 10, fontSize: 13, marginTop: 24, textAlign: 'left' }}>
            ⚠️ {error}
          </div>
        )}

        {response && status === 'sent' && (
          <div style={{ background: '#fff', border: '1px solid #d1fae5', borderRadius: 16, padding: '20px 24px', marginTop: 24, textAlign: 'left' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#059669', marginBottom: 10 }}>✅ SOS Alert Sent</div>
            {respId !== undefined && <div style={{ fontSize: 13, color: '#555', marginBottom: 4 }}>Reference ID: {respId}</div>}
            {respStatus && <div style={{ fontSize: 13, color: '#555', marginBottom: 4 }}>Status: {respStatus}</div>}
            {respMessage && <div style={{ fontSize: 13, color: '#555', marginBottom: 4 }}>{respMessage}</div>}
            {respTime && <div style={{ fontSize: 13, color: '#555', marginBottom: 4 }}>Time: {new Date(respTime).toLocaleString('en-IN')}</div>}
            {respContactNotified !== undefined && (
              <div style={{ fontSize: 13, color: '#555', marginBottom: 4 }}>
                Trusted contact notified: {respContactNotified ? 'Yes ✅' : 'No'}
              </div>
            )}
            {respExtras.map(([k, v]) => (
              <div key={k} style={{ fontSize: 13, color: '#888', marginBottom: 4 }}>{formatLabel(k)}: {String(v)}</div>
            ))}
          </div>
        )}

        <p style={{ fontSize: 12, color: '#bbb', marginTop: 32 }}>
          ⚠️ This is a hackathon demo. For real emergencies, call your local emergency number directly.
        </p>
      </div>
    </div>
  );
}
