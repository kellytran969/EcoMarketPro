import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ecomarket_user')) || null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(!!localStorage.getItem('ecomarket_token'));

  useEffect(() => {
    // Re-validate a persisted session on load
    if (localStorage.getItem('ecomarket_token')) {
      api
        .get('/auth/me')
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('ecomarket_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          setUser(null);
          localStorage.removeItem('ecomarket_token');
          localStorage.removeItem('ecomarket_user');
        })
        .finally(() => setLoading(false));
    }
  }, []);

  const saveSession = (data) => {
    localStorage.setItem('ecomarket_token', data.token);
    localStorage.setItem('ecomarket_user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    saveSession(res.data);
    return res.data.user;
  };

  const register = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    saveSession(res.data);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('ecomarket_token');
    localStorage.removeItem('ecomarket_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
