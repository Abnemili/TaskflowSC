import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../../shell/Icon';
import { act } from '../../app/store';
import { call } from '../api';
import { memberName } from '../work/logic';
import { EmptyPage, Loading, PageHead, RetryPanel } from '../work/ui';
import { PRESETS, rangeLabel, reportQuery, withFilter } from './analytics-logic';
import { Legend, LineChart, Meter, ProjectBars, Spark, StatusDonut, WorkloadBars } from './charts';

const TITLE = 'Workload at a glance';
const DENIED = 'Analytics is available to the workspace owner. Ask the owner if you need these numbers.';

function Filters({ filters, projects, onChange }) {
  const change = event => onChange(event.target.name, event.target.value);
  return <form className="analytics-filters" onSubmit={event => event.preventDefault()}>
    <label><span>Period</span><select name="preset" value={filters.preset} onChange={change}>{PRESETS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    {filters.preset === 'custom' && <>
      <label><span>From</span><input type="date" name="from" value={filters.from} onChange={change} /></label>
      <label><span>To</span><input type="date" name="to" value={filters.to} onChange={change} /></label></>}
    <label><span>Project</span><select name="projectId" value={filters.projectId} onChange={change}>
      <option value="">All projects</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
  </form>;
}

function Tiles({ summary, daily }) {
  const total = summary.total || 0, share = value => total ? Math.round((value || 0) / total * 100) : 0, rate = Math.round(summary.completionRate || 0);
  const tiles = [
    ['peach', '＋', 'Tasks created', total, 'in this period', <Spark values={daily.map(day => day.created || 0)} />],
    ['tan', '☷', 'Open', summary.open || 0, `${share(summary.open)}% of tasks`, <Meter percent={share(summary.open)} />],
    ['green', '◉', 'Completed', summary.completed || 0, `${share(summary.completed)}% of tasks`, <Spark values={daily.map(day => day.completed || 0)} />],
    ['rose', '⚑', 'Overdue', summary.overdue || 0, summary.overdue ? 'needs attention' : 'nothing late', <Meter percent={share(summary.overdue)} />],
    ['steel', '↗', 'Completion', `${rate}%`, `${summary.completed || 0} of ${total} tasks`, <Meter percent={rate} />],
  ];
  return <div className="metric-grid an-kpis">{tiles.map(([tone, icon, label, value, note, drawing]) => <div key={label} className={`metric-tile an-kpi an-${tone}`}>
    <span className="an-icon"><Icon name={icon} size={16} /></span><small>{label}</small><strong>{value}</strong><span className="an-note">{note}</span>{drawing}</div>)}</div>;
}

// Loads its own report, reloads when a filter changes, and refreshes live when
// a teammate changes a task (the analytics room on the Socket.IO connection).
function Report({ work }) {
  const workspaceId = work.activeWs, ws = work.workspace, perms = ws.perms || [];
  const [filters, setFilters] = useState({ preset: '30', from: '', to: '', projectId: '' });
  const [report, setReport] = useState(null);
  const [hidden, setHidden] = useState({ created: false, completed: false });
  const [exporting, setExporting] = useState(false);
  const revision = useRef(0);

  const load = useCallback(async () => {
    const mine = ++revision.current, query = reportQuery(filters);
    if (query.error) { setReport({ error: query.error, status: 400 }); return; }
    try {
      const data = await call(`/api/workspaces/${encodeURIComponent(workspaceId)}/analytics${query.text}`);
      if (mine === revision.current) setReport(data);
    } catch (error) { if (mine === revision.current) setReport({ error: error.message, status: error.status }); }
  }, [workspaceId, filters]);
  useEffect(() => { setReport(null); load(); }, [load]);
  useEffect(() => () => { revision.current++; }, []);

  useEffect(() => {
    act('watchAnalytics', workspaceId);
    let timer = null;
    const changed = event => {
      if (event.detail?.workspaceId && event.detail.workspaceId !== String(workspaceId)) return;
      clearTimeout(timer);
      timer = setTimeout(load, 800);
    };
    window.addEventListener('taskflow:analytics-changed', changed);
    return () => { clearTimeout(timer); window.removeEventListener('taskflow:analytics-changed', changed); act('watchAnalytics', null); };
  }, [workspaceId, load]);

  const setFilter = (name, value) => setFilters(current => withFilter(current, name, value));
  const canExport = perms.includes('analytics.export');
  const exportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const query = reportQuery(filters);
      if (query.error) throw new Error(query.error);
      const response = await fetch(`/api/workspaces/${encodeURIComponent(workspaceId)}/analytics/export${query.text}`, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'text/csv' } });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error?.message || 'The report could not be exported. Try again.');
      }
      if (!/^text\/csv(?:;|$)/i.test(response.headers.get('Content-Type') || '')) throw new Error('The service did not return a CSV report. Please try again.');
      const url = URL.createObjectURL(await response.blob()), link = document.createElement('a');
      link.href = url; link.download = 'taskflow-analytics.csv'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { act('notice', error.message); }
    finally { setExporting(false); }
  };

  if (report?.status === 403) return <EmptyPage kicker="ANALYTICS" title={TITLE} note={DENIED} to="/team" cta="Back to the dashboard" icon="↗" />;
  const head = <PageHead kicker="ANALYTICS" title={TITLE} sub="Live numbers from your workspace.">
    {canExport && <button type="button" className="button small-button" disabled={exporting} onClick={exportCsv}>{exporting ? 'Preparing CSV…' : 'Export CSV'}</button>}
  </PageHead>;
  const filterBar = <Filters filters={filters} projects={ws.projects || []} onChange={setFilter} />;
  if (report === null) return <>{head}{filterBar}<Loading>Loading your report…</Loading></>;
  if (report.error) return <>{head}{filterBar}<RetryPanel title="Analytics could not load" message={report.error} onRetry={load} /></>;
  const summary = report.summary || {}, daily = report.daily || [];
  const nameOf = id => id === null || id === undefined ? 'Unassigned' : memberName(ws, id) === 'Unassigned' ? 'Member' : memberName(ws, id);
  return <>
    {head}{filterBar}
    <Tiles summary={summary} daily={daily} />
    <div className="analytics-grid an-grid">
      <section className="panel an-activity"><div className="panel-title"><div><span className="eyebrow">ACTIVITY</span><h2>Created and completed per day</h2></div>
        <Legend hidden={hidden} onToggle={key => setHidden(current => ({ ...current, [key]: !current[key] }))} /></div>
        <LineChart daily={daily} hidden={hidden} /></section>
      <section className="panel an-status"><div className="panel-title"><div><span className="eyebrow">STATUS</span><h2>Where tasks stand</h2></div></div>
        <StatusDonut byStatus={summary.byStatus || {}} total={summary.total || 0} /></section>
      <section className="panel an-projects"><div className="panel-title"><div><span className="eyebrow">PROJECTS</span><h2>Progress by project</h2></div></div>
        <ProjectBars projects={report.projects || []} activeId={filters.projectId} onPick={value => setFilter('projectId', value)} /></section>
      <section className="panel an-workload"><div className="panel-title"><div><span className="eyebrow">WORKLOAD</span><h2>Tasks by member</h2></div></div>
        <WorkloadBars workload={report.workload || []} nameOf={nameOf} /></section>
    </div>
    <p className="analytics-meta">Tasks created {rangeLabel(report.range)} (UTC). Updates live when your team changes a task.</p>
  </>;
}

export default function Analytics({ work }) {
  if (!work.activeWs) return <EmptyPage kicker="ANALYTICS" title="Choose a workspace" note="Open a workspace to see its analytics." to="/spaces" cta="Go to your spaces" icon="↗" />;
  const ws = work.workspace;
  if (!ws) return <><PageHead kicker="ANALYTICS" title={TITLE} sub="Live numbers from your workspace." /><Loading>Loading…</Loading></>;
  if (ws.error) return <EmptyPage kicker="ANALYTICS" title={TITLE} note="We could not load this workspace." to="/team" cta="Back to the dashboard" icon="↗" />;
  if (!(ws.perms || []).includes('analytics.read')) return <EmptyPage kicker="ANALYTICS" title={TITLE} note={DENIED} to="/team" cta="Back to the dashboard" icon="↗" />;
  // A new workspace starts with fresh filters.
  return <Report key={work.activeWs} work={work} />;
}
