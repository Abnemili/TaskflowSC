import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthBackdrop from '../components/AuthBackdrop';
import Brand from '../components/Brand';
import Field from '../components/Field';
import TeaserScreen from '../components/TeaserScreen';
import { api, ApiError, errorMessage } from '../lib/api';
import { normalizeEmail, validate } from '../lib/validation';

export default function AuthPage({ signup = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state;
  const [values, setValues] = useState({ username: '', email: state?.email || '', password: '' });
  const [storageNotice, setStorageNotice] = useState(() => {
    try {
      const notice = sessionStorage.getItem('taskflow_notice');
      if (notice) sessionStorage.removeItem('taskflow_notice');
      return notice || '';
    } catch { return ''; }
  });
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  // The teaser follows the field in use, then the last one edited.
  const [focus, setFocus] = useState(null);
  const [last, setLast] = useState(null);
  const active = useRef(null);
  const failureRef = useRef(null);

  // The session cookie is httpOnly, so the app tracks "a session exists" with
  // its own marker and only then asks the API who it belongs to. Without the
  // marker there is nothing to check, and no 401 noise for signed-out visitors.
  const sessionKnown = () => /(?:^|;\s*)taskflow_known=1/.test(document.cookie);
  const markSession = () => {
    try { document.cookie = 'taskflow_known=1; Path=/; Max-Age=86400; SameSite=Lax'; } catch {}
  };

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => { if (failure) failureRef.current?.focus(); }, [failure]);

  // Someone who is already signed in belongs in the app, not in front of the
  // form. The app lives on the hash routes, so this is a real navigation.
  useEffect(() => {
    if (!sessionKnown()) return undefined;
    const controller = new AbortController();
    api.me(controller.signal)
      .then(() => { if (!controller.signal.aborted) window.location.replace('/#/spaces'); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  function update(name, value) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setLast(name);
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setFailure('');
  }

  async function submit(event) {
    event.preventDefault();
    if (active.current) return;
    const nextErrors = validate(values, signup);
    setErrors(nextErrors);
    setFailure('');
    const first = Object.keys(nextErrors)[0];
    if (first) { document.getElementById(first)?.focus(); return; }

    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    try {
      const email = normalizeEmail(values.email);
      if (signup) {
        await api.signup({ username: values.username.trim(), email, password: values.password }, controller.signal);
        navigate('/login', { replace: true, state: { notice: 'Your account is ready. Sign in to continue.', email } });
      } else {
        await api.login({ email, password: values.password }, controller.signal);
        markSession();
        window.location.replace('/#/spaces');
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setFailure(!signup && error instanceof ApiError && error.status === 401
          ? 'The email or password is incorrect.' : errorMessage(error));
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      if (active.current === controller) active.current = null;
    }
  }

  const watch = (name) => ({ onFocus: () => setFocus(name), onBlur: () => setFocus((now) => (now === name ? null : now)) });

  return <div className="auth-stage">
    <AuthBackdrop />
    <header className="auth-top">
      <Brand />
      <div className="auth-top-actions"><span>{signup ? 'Already have an account?' : 'New around here?'}</span><Link className="auth-switch" to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create an account'} <span aria-hidden="true">↗</span></Link></div>
    </header>
    <div className="auth-split">
      <section className="auth-card">
        <main id="main-content" tabIndex={-1} className="auth-main">
          <span className="section-kicker">{signup ? 'LET’S GET STARTED' : 'YOUR NEXT CHAPTER'}</span>
          <h1 className="auth-title">{signup ? <>Make room for <em>what’s next.</em></> : <>Welcome <em>back.</em></>}</h1>
          <p className="intro">{signup ? 'One account. A fresh start. Your team awaits.' : 'A clear head starts with a familiar place. Sign in to yours.'}</p>
          {(state?.notice || storageNotice) && <div className="notice" role="status">{state?.notice || storageNotice}</div>}
          {failure && <div className="alert" role="alert" tabIndex={-1} ref={failureRef}>{failure}</div>}
          <form onSubmit={submit} noValidate aria-busy={busy}>
            <fieldset disabled={busy}>
              {signup && <Field name="username" label="Username" icon="user" autoComplete="username" placeholder="e.g. youssef" value={values.username} onChange={(value) => update('username', value)} error={errors.username} hint="3–30 letters, numbers, underscores, or hyphens." {...watch('username')} />}
              <Field name="email" label="Email address" icon="mail" type="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={(value) => update('email', value)} error={errors.email} {...watch('email')} />
              <Field name="password" label="Password" icon="lock" type="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'Create a strong password' : 'Enter your password'} value={values.password} onChange={(value) => update('password', value)} error={errors.password} hint={signup ? '12–128 characters. Make it something only you know.' : undefined} {...watch('password')} />
              <button className="button primary submit" type="submit" onFocus={() => setFocus('submit')} onBlur={() => setFocus(null)}>{busy ? <><span className="spinner" aria-hidden="true" />{signup ? 'Creating your account…' : 'Signing you in…'}</> : <>{signup ? 'Create account' : 'Sign in'}<span aria-hidden="true">↗</span></>}</button>
            </fieldset>
            <p className="form-footnote">{signup ? 'After creating your account, you’ll sign in to continue.' : 'Your space, ready when you are.'}</p>
          </form>
          <div className="oauth-divider"><span>or {signup ? 'sign up' : 'sign in'} with</span></div>
        <div className="oauth-options">
          <a className="oauth-button" href="/api/users/auth/google" aria-label="Continue with Google">
            <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.2H24v8h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.7c3.9-3.6 6-8.9 6-15.2Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.2c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.4A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.8 27.7a12 12 0 0 1 0-7.4v-5.4H5.9a20 20 0 0 0 0 18.2l6.9-5.4Z"/><path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.9 14.9l6.9 5.4c1.6-4.7 6-8.2 11.2-8.2Z"/></svg>
            <span>Google</span>
          </a>
          <a className="oauth-button" href="/api/users/auth/github" aria-label="Continue with GitHub">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 .8a11.2 11.2 0 0 0-3.54 21.82c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.12.08 1.71 1.15 1.71 1.15 1 .1.76 2.56 3.94 1.82.1-.72.4-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.53 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3.01 0 4.3-2.62 5.24-5.11 5.51.4.35.76 1.02.76 2.06v3.06c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z"/></svg>
            <span>GitHub</span>
          </a>
        </div>
      </main>
      </section>
      <TeaserScreen signup={signup} values={values} focus={focus} last={last} />
    </div>
    <footer className="auth-footer"><span>© {new Date().getFullYear()} TaskFlow</span><span>Made for moving forward.</span></footer>
  </div>;
}
