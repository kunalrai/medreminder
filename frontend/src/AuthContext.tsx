import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { api } from './api';
import type { Doctor } from './api';

interface AuthContextType {
  doctor: Doctor | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; name: string; phone?: string; specialty?: string }) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api.get<Doctor>('/auth/me')
        .then((r) => setDoctor(r.data))
        .catch(() => { localStorage.removeItem('token'); setToken(null); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (email: string, password: string) => {
    const r = await api.post<{ token: string; doctor: Doctor }>('/auth/login', { email, password });
    localStorage.setItem('token', r.data.token);
    setToken(r.data.token);
    setDoctor(r.data.doctor);
  };

  const register = async (data: { email: string; password: string; name: string; phone?: string; specialty?: string }) => {
    const r = await api.post<{ token: string; doctor: Doctor }>('/auth/register', data);
    localStorage.setItem('token', r.data.token);
    setToken(r.data.token);
    setDoctor(r.data.doctor);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setDoctor(null);
  };

  return (
    <AuthContext.Provider value={{ doctor, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
