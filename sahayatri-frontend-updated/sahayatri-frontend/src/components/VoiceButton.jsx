import { useEffect } from 'react';

export default function VoiceButton({ listening, status, transcript, lastCommand, onStart, onStop }) {
  // Space bar shortcut
  useEffect(() => {
    const down = (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        if (listening) onStop(); else onStart();
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [listening, onStart, onStop]);

  const color = {
    idle: '#E07A30',
    listening: '#ef4444',
    processing: '#8b5cf6',
    done: '#10b981',
    error: '#f59e0b',
  }[status] || '#E07A30';

  const label = {
    idle: '🎤',
    listening: '🔴',
    processing: '⏳',
    done: '✅',
    error: '⚠️',
  }[status] || '🎤';

  return (
    <div style={{ position: 'fixed', bottom: 28, right: 28, zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
      {(transcript || status === 'listening') && (
        <div
          role="status"
          aria-live="polite"
          style={{
            background: '#1a1a2e', color: '#fff', padding: '10px 16px',
            borderRadius: 12, fontSize: 13, maxWidth: 260, lineHeight: 1.5,
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          }}
        >
          {status === 'listening' && <span style={{ color: '#E07A30' }}>Listening…</span>}
          {status === 'processing' && <><span style={{ color: '#8b5cf6' }}>Processing: </span>{transcript}</>}
          {status === 'done' && (
            <>
              <div><span style={{ color: '#10b981' }}>Heard: </span>{transcript}</div>
              {lastCommand && (
                <div style={{ marginTop: 4, fontSize: 11, color: lastCommand.action === 'config_error' ? '#f59e0b' : '#aaa' }}>
                  {lastCommand.action === 'config_error'
                    ? `⚠️ ${lastCommand.params?.reason === 'missing_api_key' ? 'Groq API key missing' : `Groq error: ${lastCommand.params?.reason}`}`
                    : `→ ${lastCommand.action}${lastCommand.params && Object.keys(lastCommand.params).length ? ` ${JSON.stringify(lastCommand.params)}` : ''}`}
                </div>
              )}
            </>
          )}
          {status === 'error' && <span style={{ color: '#f59e0b' }}>Try again</span>}
        </div>
      )}
      <button
        onClick={listening ? onStop : onStart}
        title="Voice control (Space)"
        style={{
          width: 60, height: 60, borderRadius: '50%',
          background: color, border: 'none', cursor: 'pointer',
          fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: listening ? `0 0 0 8px ${color}33, 0 0 0 16px ${color}1a` : '0 4px 20px rgba(0,0,0,0.25)',
          transition: 'all 0.3s ease',
          animation: listening ? 'pulse 1.5s infinite' : 'none',
        }}
        aria-label={listening ? 'Stop listening' : 'Start voice command'}
      >
        {label}
      </button>
      <div style={{ fontSize: 10, color: '#888', textAlign: 'center' }}>Press Space</div>
      <style>{`@keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.08)} }`}</style>
    </div>
  );
}
