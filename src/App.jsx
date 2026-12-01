import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AuthPage from './pages/AuthPage';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = pathname === '/signup' ? 'Create your account' : 'Sign in';
    document.title = `${page} · TaskFlow`;
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [pathname]);
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <Routes>
      <Route path="/signup" element={<AuthPage key="signup" signup />} />
      <Route path="/login" element={<AuthPage key="login" />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  </>;
}
