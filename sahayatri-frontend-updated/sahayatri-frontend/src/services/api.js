const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const getHeaders = () => {
  const token = localStorage.getItem('sahayatri_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const request = async (method, path, body) => {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: getHeaders(),
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || 'Request failed');
  }
  // Handle empty responses (204 etc.)
  const text = await res.text();
  return text ? JSON.parse(text) : null;
};

// ── Auth (AuthController) ──────────────────────────────────────────────────
export const authAPI = {
  register: (data) => request('POST', '/auth/register', data),
  login: (data) => request('POST', '/auth/login', data),
};

// ── User (UserController) ─────────────────────────────────────────────────
export const userAPI = {
  getProfile: () => request('GET', '/user/profile'),
};

// ── Routes (RouteController) ──────────────────────────────────────────────
export const routeAPI = {
  search: ({ source, destination, wheelchairAccessible, stepFree, womenSafeMode }) => {
    const params = new URLSearchParams({ source, destination });
    if (wheelchairAccessible != null) params.append('wheelchairAccessible', wheelchairAccessible);
    if (stepFree != null) params.append('stepFree', stepFree);
    if (womenSafeMode != null) params.append('womenSafeMode', womenSafeMode);
    return request('GET', `/routes/search?${params}`);
  },
};

// ── SOS (SOSController) ───────────────────────────────────────────────────
export const sosAPI = {
  trigger: (data) => request('POST', '/sos/trigger', data),
};

// ── Transport (TransportController) ──────────────────────────────────────
export const transportAPI = {
  getArrivals: (station) => request('GET', `/transport/arrivals?station=${encodeURIComponent(station)}`),
  getAlerts: (station) => request('GET', `/transport/alerts?station=${encodeURIComponent(station)}`),
  getStation: (id) => request('GET', `/transport/stations/${id}`),
  getSafeStops: (latitude, longitude) => {
    const params = new URLSearchParams();
    if (latitude != null) params.append('latitude', latitude);
    if (longitude != null) params.append('longitude', longitude);
    const qs = params.toString();
    return request('GET', `/transport/stations/safe-stops${qs ? `?${qs}` : ''}`);
  },
};

// ── Accessibility (AccessibilityController) ───────────────────────────────
export const accessibilityAPI = {
  getFeatures: (role) => request('GET', `/features/${role}`),
};
