import { createContext, useContext, useState, useEffect } from 'react';
import { userAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(() => localStorage.getItem('sahayatri_role') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('sahayatri_token');
    if (token) {
      userAPI.getProfile()
        .then(setUser)
        .catch(() => { localStorage.removeItem('sahayatri_token'); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('sahayatri_token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('sahayatri_token');
    localStorage.removeItem('sahayatri_role');
    setUser(null);
    setRole(null);
  };

  const selectRole = (r) => {
    setRole(r);
    localStorage.setItem('sahayatri_role', r);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, login, logout, selectRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
