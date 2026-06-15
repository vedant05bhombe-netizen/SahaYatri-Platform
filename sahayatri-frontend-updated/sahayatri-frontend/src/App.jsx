import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { VoiceResultsProvider, useVoiceResults } from './context/VoiceResultsContext';
import { useVoiceControl } from './hooks/useVoiceControl';

import Navbar from './components/Navbar';
import VoiceButton from './components/VoiceButton';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Categories from './pages/Categories';
import Dashboard from './pages/Dashboard';
import RoutePage from './pages/Route';
import Transport from './pages/Transport';
import SOS from './pages/SOS';
import Profile from './pages/Profile';

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { role, selectRole, logout } = useAuth();
  const voiceResults = useVoiceResults();

  const voice = useVoiceControl({
    navigate,
    currentPage: location.pathname,
    role,
    onRouteResult: (results, source, destination) => {
      voiceResults?.setRouteResult({ results, source, destination });
    },
    onArrivals: (arrivals, station) => {
      voiceResults?.setArrivalsResult({ arrivals, station });
    },
    onSafeStops: (stops) => {
      voiceResults?.setSafeStopsResult(stops);
    },
    onRoleSelect: selectRole,
    onLogout: logout,
  });

  return (
    <div>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Navbar onVoiceStart={voice.startListening} voiceListening={voice.listening} />

      <main id="main-content">
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected */}
          <Route path="/categories" element={<ProtectedRoute><Categories /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/route" element={<ProtectedRoute><RoutePage /></ProtectedRoute>} />
          <Route path="/transport" element={<ProtectedRoute><Transport /></ProtectedRoute>} />
          <Route path="/sos" element={<ProtectedRoute><SOS /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Home />} />
        </Routes>
      </main>

      <VoiceButton
        listening={voice.listening}
        status={voice.status}
        transcript={voice.transcript}
        lastCommand={voice.lastCommand}
        onStart={voice.startListening}
        onStop={voice.stopListening}
      />
    </div>
  );
}

export default function App() {
  return (
    <VoiceResultsProvider>
      <AppShell />
    </VoiceResultsProvider>
  );
}
