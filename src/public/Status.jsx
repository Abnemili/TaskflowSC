import { useCallback, useEffect, useState } from 'react';
import { PublicFrame } from './Legal';

// A live check of the application and its database, from GET /api/status.
export async function checkStatus() {
  try {
    const response = await fetch('/api/status', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    const data = await response.json().catch(() => null);
    // Only the application's own health answer counts: a 502/503 page from the proxy
    // means the application did not answer, and then the database state is unknown.
    const answered = data?.status === 'operational' || data?.status === 'degraded';
    if (!answered) return { reachable: false, operational: false, database: 'unknown', checkedAt: new Date().toISOString() };
    return { reachable: true, operational: response.ok && data.status === 'operational', database: data.database === 'available' ? 'available' : 'unavailable', checkedAt: data.checkedAt || new Date().toISOString() };
  } catch { return { reachable: false, operational: false, database: 'unknown', checkedAt: new Date().toISOString() }; }
}

const CHIP = { ok: 'Operational', bad: 'Unavailable', unknown: 'Unknown', wait: 'Checking' };
const Chip = ({ state }) => <span className={`status-chip${state === 'ok' ? '' : state === 'bad' ? ' bad' : ' wait'}`}><i />{CHIP[state] || CHIP.wait}</span>;
const Row = ({ name, detail, state }) => <div className="status-row"><div><b>{name}</b><small>{detail}</small></div><Chip state={state} /></div>;

export default function Status({ page }) {
  const [status, setStatus] = useState(null);
  const check = useCallback(async () => { setStatus(null); setStatus(await checkStatus()); }, []);
  useEffect(() => { check(); }, [check]);
  const s = status;
  const headline = !s ? 'Checking live status.' : s.operational ? 'All systems looking good.' : s.reachable ? 'One service needs attention.' : 'We can’t reach the service right now.';
  const detail = !s ? 'Contacting the TaskFlow service…' : s.operational ? 'The application and its database both answered a live check.' : s.reachable ? 'The application answered, but the database did not.' : 'Your connection may be down, or the service may be restarting.';
  return <PublicFrame page={page}><main className="legal-page"><span className="eyebrow">SERVICE STATUS</span><h1>Service status<em>.</em></h1>
    <div className="status-card"><span className={`pulse-dot${s && !s.operational ? ' alert' : ''}`} /><div><h2>{headline}</h2><p>{detail}</p></div></div>
    <div className="status-rows"><Row name="Application" detail="Sign-in, workspaces and the web app." state={s ? (s.reachable ? 'ok' : 'bad') : 'wait'} />
      <Row name="Database" detail="Projects, tasks and workspace data." state={s ? (s.database === 'available' ? 'ok' : s.database === 'unknown' ? 'unknown' : 'bad') : 'wait'} /></div>
    <p className="status-meta">{s ? `Checked at ${new Date(s.checkedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}` : ''}
      <button type="button" className="status-recheck" onClick={check}>Check again</button></p>
    <a className="under-link" href="#/home">← Back to home</a></main></PublicFrame>;
}
