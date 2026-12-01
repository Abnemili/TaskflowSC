import { useCallback, useEffect, useRef, useState } from 'react';
import Brainy from '../../components/Brainy';
import Icon from '../../shell/Icon';
import { act } from '../../app/store';
import { call, listAll } from '../api';
import { calendarDateKey, shortDate } from '../work/logic';
import { Loading, PageHead } from '../work/ui';

// Personal goals: private to the account, loaded and saved by this screen.
const clampProgress = value => Math.max(0, Math.min(100, Number(value) || 0));
const notConnected = error => [404, 405, 501].includes(error?.status);

const DAY = 86400000;
const startOfDay = date => { const copy = new Date(date); copy.setHours(0, 0, 0, 0); return copy; };

// Where a goal stands: finished, past its target, close to it, or on track.
export function goalState(goal, now = new Date()) {
  const progress = clampProgress(goal.progress);
  if (progress >= 100) return { tone: 'done', label: 'Completed', note: 'Finished' };
  if (!goal.targetAt) return { tone: 'open', label: 'No deadline', note: 'Take it at your pace' };
  const days = Math.round((startOfDay(goal.targetAt) - startOfDay(now)) / DAY);
  if (days < 0) return { tone: 'late', label: 'Past target', note: `${-days} day${days === -1 ? '' : 's'} over` };
  if (days === 0) return { tone: 'soon', label: 'Due today', note: 'Target is today' };
  if (days <= 7) return { tone: 'soon', label: 'Due soon', note: `${days} day${days === 1 ? '' : 's'} left` };
  return { tone: 'track', label: 'On track', note: `${days} days left` };
}

// Unfinished goals first, nearest target first; finished goals last.
export function sortGoals(goals) {
  const when = goal => goal.targetAt ? new Date(goal.targetAt).getTime() : Infinity;
  return goals.slice().sort((a, b) => (clampProgress(a.progress) >= 100) - (clampProgress(b.progress) >= 100) || when(a) - when(b));
}

function GoalRing({ value }) {
  const radius = 15.9, circle = 2 * Math.PI * radius;
  return <svg className="gl-ring" viewBox="0 0 36 36" width="64" height="64" aria-hidden="true">
    <circle cx="18" cy="18" r={radius} /><circle className="on" cx="18" cy="18" r={radius} strokeDasharray={`${(circle * value / 100).toFixed(1)} ${circle.toFixed(1)}`} />
  </svg>;
}

function GoalCard({ goal, busy, armed, onArm, onSave, onDelete }) {
  const progress = clampProgress(goal.progress);
  const [value, setValue] = useState(progress);
  useEffect(() => setValue(progress), [progress]);
  const state = goalState(goal);
  const changed = value !== progress;
  const nudge = step => setValue(current => Math.max(0, Math.min(100, current + step)));
  const submit = event => {
    event.preventDefault();
    if (!Number.isInteger(value) || value < 0 || value > 100) { act('notice', 'Progress must be a whole number from 0 to 100.'); return; }
    onSave(goal.id, value);
  };
  return <article className={`gl-card is-${state.tone}`}>
    <header className="gl-card-head">
      <div className="gl-ring-wrap"><GoalRing value={value} /><b>{value}<small>%</small></b></div>
      <div className="gl-card-title"><span className={`gl-tag is-${state.tone}`}>{state.label}</span><h2>{goal.title}</h2>
        <p><Icon name="◷" size={13} />{goal.targetAt ? `Target ${shortDate(goal.targetAt)} · ${state.note}` : state.note}</p></div>
    </header>
    <form className="gl-progress" onSubmit={submit}>
      <label className="gl-slider"><span className="sr-only">Progress for {goal.title}</span>
        <input type="range" name="progress" min={0} max={100} step={5} value={value} disabled={busy} aria-valuetext={`${value} percent`}
          style={{ '--gl-fill': `${value}%` }} onChange={event => setValue(Number(event.target.value))} /></label>
      <div className="gl-progress-actions">
        <button type="button" className="gl-step" disabled={busy || value <= 0} onClick={() => nudge(-10)} aria-label="Lower progress by 10">−10</button>
        <button type="button" className="gl-step" disabled={busy || value >= 100} onClick={() => nudge(10)} aria-label="Raise progress by 10">+10</button>
        {changed ? <><button className="button small-button" type="submit" disabled={busy}>Save {value}%</button>
          <button type="button" className="gl-link" disabled={busy} onClick={() => setValue(progress)}>Undo</button></>
          : progress < 100 && <button type="button" className="button small-button ghost-button" disabled={busy} onClick={() => onSave(goal.id, 100)}>Mark done</button>}
      </div>
    </form>
    <footer className="gl-card-foot">
      {armed
        ? <div className="tf-danger" role="alert"><p><b>Delete this goal?</b> This cannot be undone.</p><div>
          <button type="button" className="row-danger" disabled={busy} onClick={() => onDelete(goal.id)}>Delete goal</button>
          <button type="button" className="ghost-button" disabled={busy} onClick={() => onArm(null)}>Keep it</button></div></div>
        : <button type="button" className="tf-delete-link" disabled={busy} onClick={() => onArm(goal.id)}>Delete goal</button>}
    </footer>
  </article>;
}

const IDEAS = ['Finish a course this month', 'Ship one side project', 'Clear my overdue tasks', 'Read one book a month'];

function NewGoal({ busy, onCreate }) {
  const [title, setTitle] = useState('');
  const [day, setDay] = useState('');
  const submit = async event => {
    event.preventDefault();
    const text = title.trim();
    if (!text || text.length > 200 || (day && !calendarDateKey(day))) { act('notice', 'Enter a goal title and a valid target date.'); return; }
    if (await onCreate(text, day)) { setTitle(''); setDay(''); }
  };
  return <form className="panel goal-create gl-create" onSubmit={submit}>
    <span className="eyebrow">YOUR NEXT CHAPTER</span><h2>A goal to grow into.</h2>
    <label htmlFor="goal-title">Goal</label>
    <input id="goal-title" name="title" required maxLength={200} value={title} placeholder="What would you like to achieve?" disabled={busy} onChange={event => setTitle(event.target.value)} />
    <div className="gl-ideas" aria-label="Ideas">{IDEAS.map(idea => <button key={idea} type="button" disabled={busy} onClick={() => setTitle(idea)}>{idea}</button>)}</div>
    <label htmlFor="goal-target">Target date <small>Optional</small></label>
    <input id="goal-target" name="targetAt" type="date" value={day} disabled={busy} onChange={event => setDay(event.target.value)} />
    <p className="field-note">Private to your account. Nobody in your workspaces sees your goals.</p>
    <button className="button dark-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Create goal'}</button>
  </form>;
}

const FILTERS = [['all', 'All'], ['active', 'In progress'], ['done', 'Completed']];

function Summary({ rows }) {
  const done = rows.filter(goal => clampProgress(goal.progress) >= 100).length;
  const late = rows.filter(goal => goalState(goal).tone === 'late').length;
  const average = rows.length ? Math.round(rows.reduce((sum, goal) => sum + clampProgress(goal.progress), 0) / rows.length) : 0;
  const next = sortGoals(rows).find(goal => clampProgress(goal.progress) < 100 && goal.targetAt && goalState(goal).tone !== 'late');
  return <section className="gl-summary" aria-label="Goals overview">
    <div className="gl-summary-main"><div className="gl-ring-wrap big"><GoalRing value={average} /><b>{average}<small>%</small></b></div>
      <div><span className="eyebrow">OVERALL</span><h2>{done} of {rows.length} goal{rows.length === 1 ? '' : 's'} done</h2><p>Average progress across every goal.</p></div></div>
    <div className="gl-summary-stat"><small>In progress</small><strong>{rows.length - done}</strong></div>
    <div className={`gl-summary-stat${late ? ' is-late' : ''}`}><small>Past target</small><strong>{late}</strong></div>
    <div className="gl-summary-stat gl-summary-next"><small>Next target</small><strong>{next ? shortDate(next.targetAt) : '—'}</strong><span>{next ? next.title : 'No upcoming dates'}</span></div>
  </section>;
}

export default function Goals({ work }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(null);
  const [filter, setFilter] = useState('all');
  // Answers that arrive after the account changed or the page closed are dropped.
  const revision = useRef(0);
  const account = work.accountId;

  const load = useCallback(async () => {
    const mine = ++revision.current, current = () => mine === revision.current;
    setLoading(true); setError(null);
    try { const list = await listAll('/api/me/goals', 'goals', current); if (current()) setRows(list); }
    catch (failure) { if (current()) setError(failure); }
    finally { if (current()) setLoading(false); }
  }, []);
  useEffect(() => { setRows(null); setArmed(null); load(); return () => { revision.current++; }; }, [account, load]);

  // Every write runs alone and keeps the list in step with the server's answer.
  const write = async (task, done) => {
    if (busy) return false;
    const mine = revision.current;
    setBusy(true);
    try { const data = await task(); if (mine !== revision.current) return false; setError(null); done(data); return true; }
    catch (failure) { if (mine === revision.current) act('notice', failure.message); return false; }
    finally { if (mine === revision.current) setBusy(false); }
  };
  const create = (title, day) => write(
    () => call('/api/me/goals', { method: 'POST', body: { title, targetAt: day ? new Date(`${day}T12:00:00`).toISOString() : null } }),
    data => {
      if (!data?.goal?.id) throw new Error('The service did not confirm this goal. Please retry.');
      setRows(list => [...(list || []), data.goal]); act('notice', 'Goal created.');
    });
  const save = (id, progress) => write(
    () => call(`/api/me/goals/${encodeURIComponent(id)}`, { method: 'PATCH', body: { progress } }),
    data => {
      if (!data?.goal?.id) throw new Error('The service did not confirm the updated goal.');
      setRows(list => list.map(row => row.id === id ? data.goal : row)); act('notice', 'Goal updated.');
    });
  const remove = id => write(
    () => call(`/api/me/goals/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    () => { setRows(list => list.filter(row => row.id !== id)); setArmed(null); act('notice', 'Goal deleted.'); });

  const all = rows || [];
  const shown = sortGoals(all).filter(goal => filter === 'all' || (filter === 'done') === (clampProgress(goal.progress) >= 100));
  return <>
    <PageHead kicker="PERSONAL SPACE" title="Small steps. Meaningful goals." sub="Choose what matters and make your progress visible." />
    {error && <div className="planning-notice" role="status">
      <p>{notConnected(error) ? 'Personal goals are not connected yet. Your draft stays here while the service is being prepared.' : error.message}</p>
      <button className="quiet-button" type="button" onClick={load}>Try again</button></div>}
    {all.length > 0 && <Summary rows={all} />}
    <div className="tf-goals gl-layout">
      <div className="gl-main">
        {all.length > 0 && <div className="gl-filters" role="group" aria-label="Show goals">{FILTERS.map(([code, label]) => {
          const count = code === 'all' ? all.length : all.filter(goal => (code === 'done') === (clampProgress(goal.progress) >= 100)).length;
          return <button key={code} type="button" className={filter === code ? 'on' : ''} aria-pressed={filter === code} onClick={() => setFilter(code)}>{label}<i>{count}</i></button>;
        })}</div>}
        <div className="gl-grid">
          {shown.map(goal => <GoalCard key={goal.id} goal={goal} busy={busy} armed={armed === goal.id} onArm={setArmed} onSave={save} onDelete={remove} />)}
          {all.length > 0 && !shown.length && <p className="panel-empty gl-none">{filter === 'done' ? 'No finished goals yet. The first one is the best one.' : 'Everything is done. Time for a new goal.'}</p>}
          {!loading && !all.length && !error && <article className="goal-empty gl-empty">
            <Brainy pose="point" />
            <div><p className="panel-empty">Your goals will appear here. Start with one clear outcome.</p>
              <ul><li>Pick something you can finish in weeks, not years.</li><li>Give it a target date to keep it honest.</li><li>Nudge the progress as you go.</li></ul></div>
          </article>}
        </div>
      </div>
      <NewGoal busy={busy} onCreate={create} />
    </div>
    {loading && <Loading>Loading your goals…</Loading>}
  </>;
}
