import { useState, useCallback, useRef } from 'react';
import { VoiceRecognizer, parseVoiceCommand, speak } from '../services/voice';
import { routeAPI, sosAPI, transportAPI } from '../services/api';
import { getCurrentCoords } from '../utils/geolocation';

export function useVoiceControl({ navigate, currentPage, role, onRouteResult, onArrivals, onSafeStops, onRoleSelect, onLogout }) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState('idle'); // idle | listening | processing | done | error
  const [lastCommand, setLastCommand] = useState(null);
  const recognizerRef = useRef(null);

  // ── helpers ──────────────────────────────────────────────────────────────

  const scrollToTarget = (target) => {
    const t = (target || '').toLowerCase().trim();
    if (!t) { speak('Please tell me where to scroll.'); return; }
    const candidates = Array.from(document.querySelectorAll('h1, h2, h3, h4, label, button, a, [id]'));
    const match = candidates.find(el => {
      const text = (el.textContent || '').toLowerCase();
      const id = (el.id || '').toLowerCase();
      return text.includes(t) || id.includes(t.replace(/\s+/g, '-'));
    });
    if (match) {
      match.scrollIntoView({ behavior: 'smooth', block: 'center' });
      speak(`Scrolled to ${target}`);
    } else {
      speak(`I could not find "${target}" on this page.`);
    }
  };

  const fillField = (field, value) => {
    const label = (field || '').toLowerCase().trim();
    if (!label) { speak('Please tell me which field to fill.'); return; }
    let input = null;
    const labels = Array.from(document.querySelectorAll('label'));
    const labelEl = labels.find(l => (l.textContent || '').toLowerCase().includes(label));
    if (labelEl) {
      const forId = labelEl.getAttribute('for');
      if (forId) input = document.getElementById(forId);
    }
    if (!input) {
      input = Array.from(document.querySelectorAll('input, textarea')).find(el => {
        const hay = `${el.placeholder || ''} ${el.getAttribute('aria-label') || ''} ${el.name || ''} ${el.id || ''} ${el.type || ''}`.toLowerCase();
        return hay.includes(label) ||
          (label === 'email' && el.type === 'email') ||
          (label === 'password' && el.type === 'password') ||
          (label === 'phone' && el.type === 'tel');
      });
    }
    if (input) {
      const proto = input.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(input, value); else input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
      speak(`Set ${field} to ${value}`);
    } else {
      speak(`I could not find a field for "${field}" on this page.`);
    }
  };

  const submitForm = () => {
    const form = document.querySelector('form');
    const submitBtn = form?.querySelector('button[type="submit"]') ||
      Array.from(document.querySelectorAll('button')).find(b => {
        const t = (b.textContent || '').toLowerCase();
        return ['login', 'create account', 'search', 'register', 'get arrivals', 'search routes'].some(k => t.includes(k));
      });
    if (submitBtn) { speak('Submitting'); submitBtn.click(); }
    else if (form) { speak('Submitting'); form.requestSubmit ? form.requestSubmit() : form.submit(); }
    else speak('I could not find a form to submit on this page.');
  };

  // ── main intent handler ──────────────────────────────────────────────────

  const executeCommand = useCallback(async (parsed) => {
    const { intent, entities } = parsed;

    switch (intent) {

      case 'navigation': {
        const dest = (entities.destination || '').toLowerCase().replace(/\s+/g, '');
        speak(`Navigating to ${entities.destination}`);
        navigate(`/${dest === 'home' ? '' : dest}`);
        break;
      }

      case 'route_search':
        speak(`Searching route from ${entities.source} to ${entities.destination}`);
        navigate('/route');
        if (onRouteResult) {
          try {
            const results = await routeAPI.search({
              source: entities.source,
              destination: entities.destination,
              wheelchairAccessible: role === 'PHYSICAL' ? true : undefined,
              womenSafeMode: role === 'WOMEN_SAFETY' ? true : undefined,
            });
            onRouteResult(results, entities.source, entities.destination);
          } catch {
            speak('Could not fetch routes. Please try again.');
          }
        }
        break;

      case 'ticket_booking':
        speak(`Booking a ticket from ${entities.source} to ${entities.destination}`);
        navigate('/transport');
        break;

      case 'ticket_view':
        speak('Showing your tickets');
        navigate('/transport');
        break;

      case 'ticket_cancel':
        speak('Opening ticket cancellation');
        navigate('/transport');
        break;

      case 'live_arrivals':
        speak(`Getting arrivals for ${entities.station}`);
        navigate('/transport');
        if (onArrivals) {
          try {
            const arrivals = await transportAPI.getArrivals(entities.station);
            onArrivals(arrivals, entities.station);
          } catch {
            speak('Could not fetch arrival times.');
          }
        }
        break;

      case 'sos':
      case 'safety':
        speak('Triggering SOS alert. Help is on the way.');
        navigate('/sos');
        try {
          navigator.geolocation.getCurrentPosition(async (pos) => {
            await sosAPI.trigger({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              message: 'Voice-triggered SOS',
            });
          }, async () => {
            await sosAPI.trigger({ latitude: 0, longitude: 0, message: 'Voice-triggered SOS' });
          });
        } catch { /* handled by SOS page */ }
        break;

      case 'caregiver':
        if (entities.action === 'call') {
          speak('Calling your caregiver');
          navigate('/sos');
        } else if (entities.action === 'share_location') {
          speak('Sharing your location with caregiver');
          navigate('/sos');
        } else {
          speak('Opening caregiver options');
          navigate('/sos');
        }
        break;

      case 'communication':
        speak('Opening communication options');
        navigate('/dashboard');
        break;

      case 'accessibility':
        speak(`Requesting ${entities.service || 'accessibility service'}`);
        navigate('/dashboard');
        break;

      case 'location':
        speak('Getting your current location');
        try {
          const coords = await getCurrentCoords();
          if (coords) speak(`You are at latitude ${coords.latitude.toFixed(4)}, longitude ${coords.longitude.toFixed(4)}`);
          else speak('Could not determine your location.');
        } catch {
          speak('Location access was denied.');
        }
        break;

      case 'facility_search':
        speak(`Finding nearest ${entities.facility}`);
        navigate('/transport');
        if (onSafeStops) {
          try {
            const coords = await getCurrentCoords();
            const stops = await transportAPI.getSafeStops(coords?.latitude, coords?.longitude);
            onSafeStops(stops);
          } catch {
            speak('Could not fetch facility information.');
          }
        }
        break;

      case 'staff_assistance':
        speak('Requesting staff assistance');
        navigate('/sos');
        break;

      case 'voice_control':
        if (entities.action === 'read_screen') {
          const body = document.body?.innerText?.slice(0, 500) || '';
          speak(body || 'Nothing to read on this page.');
        } else {
          speak('Voice control action received.');
        }
        break;

      case 'ui_control': {
        const action = entities.action;
        if (action === 'scroll') {
          speak(`Scrolling ${entities.direction}`);
          window.scrollBy({ top: entities.direction === 'down' ? 400 : -400, behavior: 'smooth' });
        } else if (action === 'scroll_to') {
          scrollToTarget(entities.target);
        } else if (action === 'fill_field') {
          fillField(entities.field, entities.value ?? '');
        } else if (action === 'submit') {
          submitForm();
        } else if (action === 'click') {
          const btns = Array.from(document.querySelectorAll('button, a'));
          const match = btns.find(b => b.textContent?.toLowerCase().includes((entities.target || '').toLowerCase()));
          if (match) { match.click(); speak(`Clicked ${entities.target}`); }
          else speak(`Could not find "${entities.target}" to click.`);
        } else {
          speak('UI action not recognized.');
        }
        break;
      }

      case 'authentication':
        if (entities.action === 'logout') {
          speak('Logging out. Goodbye!');
          if (onLogout) onLogout();
          navigate('/');
        } else if (entities.action === 'login') {
          navigate('/login');
        } else if (entities.action === 'register') {
          navigate('/register');
        }
        break;

      case 'profile':
        speak('Opening your profile');
        navigate('/profile');
        break;

      case 'role_selection':
        speak(`Setting mode to ${(entities.role || '').toLowerCase()}`);
        if (onRoleSelect) onRoleSelect(entities.role);
        navigate('/dashboard');
        break;

      case 'general_info':
        speak(entities.response || 'How can I help you?');
        break;

      default:
        speak(`I heard "${entities.text || 'something'}", but I am not sure how to do that yet. Try things like "go home", "search route", or "help me".`);
    }
  }, [navigate, role, onRouteResult, onArrivals, onSafeStops, onRoleSelect, onLogout]);

  // ── recognition lifecycle ────────────────────────────────────────────────

  const startListening = useCallback(() => {
    if (listening) return;
    setListening(true);
    setStatus('listening');
    setTranscript('');

    recognizerRef.current = new VoiceRecognizer(
      async (text) => {
        setTranscript(text);
        setStatus('processing');
        setListening(false);
        const parsed = await parseVoiceCommand(text, currentPage, role);
        setLastCommand(parsed);
        setStatus('done');
        await executeCommand(parsed);
        setTimeout(() => setStatus('idle'), 3000);
      },
      () => {
        setStatus('error');
        setListening(false);
        speak('Sorry, I could not hear you. Please try again.');
        setTimeout(() => setStatus('idle'), 2000);
      },
      () => { setListening(false); }
    );
    recognizerRef.current.start();
  }, [listening, currentPage, role, executeCommand]);

  const stopListening = useCallback(() => {
    recognizerRef.current?.stop();
    setListening(false);
    setStatus('idle');
  }, []);

  return { listening, transcript, status, lastCommand, startListening, stopListening };
}
