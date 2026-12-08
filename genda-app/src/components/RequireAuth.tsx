import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { authApi, clearAuthSession, getAuthToken } from '../services/api';
import { GendaLoader } from './GendaLoader';

export function RequireAuth() {
  const token = getAuthToken();
  const [status, setStatus] = useState<'checking' | 'ok' | 'unauthorized'>(() =>
    token ? 'checking' : 'unauthorized'
  );

  useEffect(() => {
    if (!token) {
      setStatus('unauthorized');
      return;
    }
    let active = true;
    authApi
      .me()
      .then(() => {
        if (active) setStatus('ok');
      })
      .catch(() => {
        clearAuthSession();
        if (active) setStatus('unauthorized');
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (status === 'checking') {
    return <GendaLoader message="Verificando sessão..." />;
  }

  if (status === 'unauthorized') {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
