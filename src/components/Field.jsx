import { useState } from 'react';

const ICONS = {
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
  lock: <><rect x="5" y="10" width="14" height="10" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
};

export default function Field({ name, label, value, onChange, type = 'text', autoComplete, placeholder, error, hint, icon, onFocus, onBlur }) {
  const [visible, setVisible] = useState(false);
  const password = type === 'password';
  return <div className="field">
    <label htmlFor={name}>{label}</label>
    <div className={`input-wrap${icon ? ' has-icon' : ''}`}>
      {icon && <svg className="field-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{ICONS[icon]}</svg>}
      <input id={name} name={name} type={password && visible ? 'text' : type} value={value}
        onChange={(event) => onChange(event.target.value)} onFocus={onFocus} onBlur={onBlur} autoComplete={autoComplete} placeholder={placeholder}
        spellCheck={false} autoCapitalize="none" required aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined} />
      {password && <button className="reveal" type="button" onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{visible
          ? <><path d="M3 3l18 18" /><path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c5 0 8.5 4 9.5 6a12 12 0 0 1-3 3.6M6.4 7.6A12.4 12.4 0 0 0 2.5 12c1 2 4.5 6 9.5 6 1.6 0 3-.4 4.3-1" /></>
          : <><path d="M2.5 12C3.5 10 7 6 12 6s8.5 4 9.5 6c-1 2-4.5 6-9.5 6s-8.5-4-9.5-6Z" /><circle cx="12" cy="12" r="3" /></>}</svg>
      </button>}
    </div>
    {error ? <p className="field-error" id={`${name}-error`}>{error}</p> : hint ? <p className="hint" id={`${name}-hint`}>{hint}</p> : null}
  </div>;
}
