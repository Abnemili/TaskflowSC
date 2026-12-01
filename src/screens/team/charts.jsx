import { dayLabel, STATUS_ORDER } from './analytics-logic';

// Plain SVG charts drawn from the report's real numbers. Colours come from the
// chart-* and donut-* classes, so they follow the theme.
export function Spark({ values }) {
  if (values.length < 2) return <span className="an-spark" />;
  const W = 120, H = 30, max = Math.max(1, ...values);
  const points = values.map((value, index) => `${(index * W / (values.length - 1)).toFixed(1)},${(H - 2 - (value / max) * (H - 4)).toFixed(1)}`).join(' ');
  return <svg className="an-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
    <polygon points={`0,${H} ${points} ${W},${H}`} /><polyline points={points} /></svg>;
}

export const Meter = ({ percent }) => <span className="an-meter" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} /></span>;

const SERIES = [['created', 'Created'], ['completed', 'Completed']];

export function Legend({ hidden, onToggle }) {
  return <div className="chart-legend">{SERIES.map(([key, label]) => <button key={key} type="button" className={`chart-key chart-${key}${hidden[key] ? ' is-off' : ''}`}
    aria-pressed={!hidden[key]} onClick={() => onToggle(key)}><i />{label}</button>)}</div>;
}

export function LineChart({ daily, hidden }) {
  if (!daily.length) return <p className="panel-empty">No days in this range.</p>;
  const W = 640, H = 220, L = 34, R = 12, T = 12, B = 28, iw = W - L - R, ih = H - T - B;
  const max = Math.max(1, ...daily.map(day => Math.max(day.created || 0, day.completed || 0)));
  const x = index => L + (daily.length === 1 ? iw / 2 : index * iw / (daily.length - 1));
  const y = value => T + ih - (value / max) * ih;
  const unique = (value, index, list) => list.indexOf(value) === index;
  const ticks = [0, Math.ceil(max / 2), max].filter(unique);
  const labelled = [0, Math.floor((daily.length - 1) / 2), daily.length - 1].filter(unique);
  const total = key => daily.reduce((sum, day) => sum + (day[key] || 0), 0);
  const series = key => {
    if (hidden[key]) return null;
    const points = daily.map((day, index) => `${x(index)},${y(day[key] || 0)}`).join(' ');
    return <g key={key}><polygon className={`chart-area chart-${key}`} points={`${x(0)},${T + ih} ${points} ${x(daily.length - 1)},${T + ih}`} />
      <polyline className={`chart-line chart-${key}`} points={points} /></g>;
  };
  return <svg className="chart chart-lines" viewBox={`0 0 ${W} ${H}`} role="img"
    aria-label={`${total('created')} tasks created and ${total('completed')} completed over ${daily.length} days`}>
    {ticks.map(value => <g key={value}><line className="chart-grid" x1={L} x2={W - R} y1={y(value)} y2={y(value)} />
      <text className="chart-axis" x={L - 6} y={y(value) + 4} textAnchor="end">{value}</text></g>)}
    {labelled.map(index => <text key={index} className="chart-axis" x={x(index)} y={H - 8}
      textAnchor={index === 0 ? 'start' : index === daily.length - 1 ? 'end' : 'middle'}>{dayLabel(daily[index].date)}</text>)}
    {series('created')}{series('completed')}
    {daily.map((day, index) => <g key={day.date || index} className="chart-point">
      <rect x={x(index) - iw / daily.length / 2} y={T} width={Math.max(4, iw / daily.length)} height={ih} />
      {!hidden.created && <circle className="chart-dot chart-created" cx={x(index)} cy={y(day.created || 0)} r="3" />}
      {!hidden.completed && <circle className="chart-dot chart-completed" cx={x(index)} cy={y(day.completed || 0)} r="3" />}
      <title>{`${dayLabel(day.date)}: ${day.created || 0} created, ${day.completed || 0} completed`}</title>
    </g>)}
  </svg>;
}

export function StatusDonut({ byStatus, total }) {
  if (!total) return <p className="panel-empty">No tasks were created in this range.</p>;
  const C = 2 * Math.PI * 42;
  let offset = 0;
  const arcs = STATUS_ORDER.map(([key, label], index) => {
    const value = byStatus[key] || 0;
    if (!value) return null;
    const length = value / total * C, start = offset;
    offset += length;
    return <circle key={key} className={`donut-seg donut-${index}`} cx="60" cy="60" r="42" strokeDasharray={`${length} ${C - length}`} strokeDashoffset={-start}>
      <title>{`${label}: ${value} (${Math.round(value / total * 100)}%)`}</title></circle>;
  });
  return <div className="donut-wrap">
    <svg className="chart chart-donut" viewBox="0 0 120 120" role="img" aria-label="Task status breakdown">{arcs}
      <text className="donut-total" x="60" y="58" textAnchor="middle">{total}</text><text className="chart-axis" x="60" y="74" textAnchor="middle">tasks</text></svg>
    <ul className="donut-legend">{STATUS_ORDER.map(([key, label], index) => <li key={key}><i className={`donut-${index}`} />{label}<b>{byStatus[key] || 0}</b></li>)}</ul>
  </div>;
}

export function ProjectBars({ projects, activeId, onPick }) {
  if (!projects.length) return <p className="panel-empty">No projects yet.</p>;
  return <div className="bar-list">{projects.map(project => {
    const total = project.total || 0, done = project.completed || 0, percent = total ? Math.round(done / total * 100) : 0;
    const active = String(activeId) === String(project.projectId);
    return <button key={project.projectId} type="button" className={`bar-row${active ? ' is-active' : ''}`} title={active ? 'Show all projects' : 'Filter to this project'}
      onClick={() => onPick(active ? '' : String(project.projectId))}>
      <span className="bar-label"><b>{project.name}</b><small>{done} of {total} done</small></span>
      <span className="bar-track"><span className="bar-fill" style={{ width: `${percent}%` }} /></span>
      <span className="bar-value">{Math.round(project.completionRate || 0)}%</span>
    </button>;
  })}</div>;
}

export function WorkloadBars({ workload, nameOf }) {
  if (!workload.length) return <p className="panel-empty">No tasks in this range.</p>;
  const max = Math.max(1, ...workload.map(row => (row.open || 0) + (row.completed || 0)));
  return <div className="bar-list">{workload.map(row => {
    const open = row.open || 0, done = row.completed || 0, name = nameOf(row.assigneeId);
    return <div key={String(row.assigneeId)} className="bar-row" title={`${name}: ${open} open, ${done} completed`}>
      <span className="bar-label"><b>{name}</b><small>{open} open · {done} completed</small></span>
      <span className="bar-track"><span className="bar-fill bar-done" style={{ width: `${done / max * 100}%` }} /><span className="bar-fill bar-open" style={{ width: `${open / max * 100}%` }} /></span>
      <span className="bar-value">{open + done}</span>
    </div>;
  })}</div>;
}
