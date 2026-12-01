import Icon from '../shell/Icon';
import { act } from '../app/store';
import PublicNav from './PublicNav';

// Shown while a cold page load confirms the session cookie with /api/me.
export function SessionCheck({ page }) {
  return <><PublicNav page={page} /><main className="admin-gate"><div className="state-page"><span className="state-symbol"><Icon name="shield" size={26} /></span><span className="eyebrow">YOUR ACCOUNT</span>
    <h1>{page.accountError ? 'Session check unavailable' : 'Checking your session…'}</h1>
    {page.accountError ? <><p role="alert">{page.accountError}</p><button type="button" className="button dark-button" onClick={() => act('retrySession')}>Try again</button></>
      : <p role="status">{page.profileRoute ? 'Confirming your account before opening your profile.' : 'Confirming your account before opening your workspace.'}</p>}
  </div></main></>;
}

// The admin console exists only after GET /api/admin/me answers 200.
export function AdminCheck({ page }) {
  return <><PublicNav page={page} /><main className="admin-gate"><div className="state-page admin-check"><span className="state-symbol"><Icon name="shield" size={26} /></span><span className="eyebrow">PLATFORM ADMIN</span>
    <h1>Checking your access…</h1><p>Confirming that this account can administer TaskFlow.</p></div></main></>;
}
