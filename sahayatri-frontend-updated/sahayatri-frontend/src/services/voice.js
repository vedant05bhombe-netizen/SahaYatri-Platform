const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

// ── Groq intent parser ────────────────────────────────────────────────────
export const parseVoiceCommand = async (transcript, currentPage, userRole) => {
  const systemPrompt = `You are the voice assistant for SahaYatri, an accessibility-focused transit platform.
Current page: ${currentPage} User role: ${userRole || 'none'}
Return ONLY valid JSON.
Schema:
{ "intent": "string", "entities": {}, "confidence": 0.0 }
Allowed intents:
navigation route_search ticket_booking ticket_cancel ticket_view live_arrivals sos safety caregiver communication accessibility location facility_search staff_assistance voice_control ui_control authentication profile role_selection general_info unknown
Examples:
"go home"
{ "intent": "navigation", "entities": { "destination": "home" }, "confidence": 0.98 }
"search route from Nagpur to Mumbai"
{ "intent": "route_search", "entities": { "source": "Nagpur", "destination": "Mumbai" }, "confidence": 0.99 }
"book a ticket from Nagpur to Pune tomorrow morning"
{ "intent": "ticket_booking", "entities": { "source": "Nagpur", "destination": "Pune", "date": "tomorrow", "time": "morning" }, "confidence": 0.98 }
"show arrivals at Sitabuldi"
{ "intent": "live_arrivals", "entities": { "station": "Sitabuldi" }, "confidence": 0.98 }
"I am blind"
{ "intent": "role_selection", "entities": { "role": "BLIND" }, "confidence": 0.99 }
"where am I"
{ "intent": "location", "entities": { "request": "current_location" }, "confidence": 0.99 }
"find nearest elevator"
{ "intent": "facility_search", "entities": { "facility": "elevator" }, "confidence": 0.98 }
"request wheelchair"
{ "intent": "accessibility", "entities": { "service": "wheelchair" }, "confidence": 0.98 }
"call my caregiver"
{ "intent": "caregiver", "entities": { "action": "call" }, "confidence": 0.99 }
"share my location"
{ "intent": "caregiver", "entities": { "action": "share_location" }, "confidence": 0.99 }
"help me"
{ "intent": "sos", "entities": { "severity": "high" }, "confidence": 0.99 }
"scroll down"
{ "intent": "ui_control", "entities": { "action": "scroll", "direction": "down" }, "confidence": 0.99 }
"click login"
{ "intent": "ui_control", "entities": { "action": "click", "target": "login" }, "confidence": 0.99 }
"set email to vedant at gmail dot com"
{ "intent": "ui_control", "entities": { "action": "fill_field", "field": "email", "value": "vedant@gmail.com" }, "confidence": 0.99 }
"read screen"
{ "intent": "voice_control", "entities": { "action": "read_screen" }, "confidence": 0.99 }
"logout"
{ "intent": "authentication", "entities": { "action": "logout" }, "confidence": 0.99 }
"submit"
{ "intent": "ui_control", "entities": { "action": "submit" }, "confidence": 0.99 }
"scroll to safe stops"
{ "intent": "ui_control", "entities": { "action": "scroll_to", "target": "safe stops" }, "confidence": 0.98 }
"show my tickets"
{ "intent": "ticket_view", "entities": {}, "confidence": 0.98 }
"cancel my ticket"
{ "intent": "ticket_cancel", "entities": {}, "confidence": 0.97 }
"request staff help"
{ "intent": "staff_assistance", "entities": {}, "confidence": 0.98 }
Convert spoken formats naturally: at → @ dot → . double zero → 00 triple nine → 999
If unsure: { "intent": "unknown", "entities": { "text": "" }, "confidence": 0.2 }`;

  if (!GROQ_API_KEY) {
    console.warn('[voice] VITE_GROQ_API_KEY is not set. Add it to your .env file and restart the dev server.');
    return { intent: 'unknown', entities: { text: transcript, reason: 'missing_api_key' }, confidence: 0 };
  }

  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 200,
        temperature: 0.1,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: transcript },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error('[voice] Groq API error:', res.status, body);
      return { intent: 'unknown', entities: { text: transcript, reason: `groq_${res.status}` }, confidence: 0 };
    }
    const data = await res.json();
    const text = data.choices[0].message.content;
    return JSON.parse(text);
  } catch (e) {
    console.error('[voice] Groq parse error:', e);
    return { intent: 'unknown', entities: { text: transcript, reason: e.message }, confidence: 0 };
  }
};

// ── Text-to-Speech (browser) ──────────────────────────────────────────────
export const speak = (text, opts = {}) => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.rate = opts.rate || 0.95;
  utt.pitch = opts.pitch || 1;
  utt.volume = opts.volume || 1;
  window.speechSynthesis.speak(utt);
};

// ── Web Speech Recognition ────────────────────────────────────────────────
export class VoiceRecognizer {
  constructor(onResult, onError, onEnd) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      onError('Speech recognition not supported in this browser. Use Chrome.');
      return;
    }
    this.recognition = new SR();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = 'en-IN';
    this.recognition.maxAlternatives = 1;

    this.recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      onResult(transcript);
    };
    this.recognition.onerror = (e) => onError(e.error);
    this.recognition.onend = () => onEnd && onEnd();
  }

  start() { this.recognition?.start(); }
  stop() { this.recognition?.stop(); }
  abort() { this.recognition?.abort(); }
}
