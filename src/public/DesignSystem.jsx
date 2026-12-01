import Brainy from '../components/Brainy';
import Icon from '../shell/Icon';
import { act } from '../app/store';
import { Guide } from '../screens/manage/parts';
import { BoardCard } from '../screens/work/ProjectDetail';
import { localDayKey } from '../screens/work/logic';
import { AddBar, Avatar, Due, Kpi, Loading, PageHead, PresenceChip, Priority, RetryPanel, Ring, StatusPill } from '../screens/work/ui';
import AppBrand from '../shell/AppBrand';
import { PublicFrame } from './Legal';

// The design system page (#/design): palette, type scale, icons and every
// named reusable component, each rendered with the real component the app
// uses, so this page cannot drift from the screens.
const TOKENS = [
  ['--surface', 'Card and panel background'], ['--surface-2', 'Page background'], ['--surface-3', 'Raised and hover fills'],
  ['--line', 'Borders and dividers'], ['--ink', 'Main text, primary buttons'], ['--ink-2', 'Body text'], ['--muted', 'Hints and captions'],
  ['--accent', 'Brand terracotta'], ['--accent-strong', 'Links, serif notes'], ['--peach', 'Highlights, charts'], ['--tan', 'Active items, pills'],
  ['--rose', 'Tags, avatars'], ['--steel', 'Bands, second chart series'], ['--success', 'Healthy, online'], ['--danger', 'Errors, delete'],
];
export const ICONS = ['◉', '☷', '◇', '▦', '▥', '▣', '☻', '▤', '↗', '◌', '⌕', '⚿', '◫', 'lock', '♧', '◈', '⚑', '⚙', 'shield', '◷', '＋', 'menu'];
const day = offset => new Date(Date.now() + offset * 86400000).toISOString();
const toast = () => act('notice', 'Saved. This is the toast component.');
const DEMO_WORKSPACE = { members: [{ id: 'm1', user: { username: 'Maya Rivera' } }] };

// [name, defined in, reused in, live example]
export function components() {
  return [
    ['Button', 'theme.css .button / .primary-button', 'Every form submit, hero, empty states, status page',
      <><button type="button" className="button">Create project</button> <button type="button" className="button" disabled>Saving…</button></>],
    ['Ghost button', 'theme.css .ghost-button', 'Secondary actions, landing hero, cancel buttons', <button type="button" className="ghost-button">See how it works</button>],
    ['Danger button', 'theme.css .row-danger', 'Remove member, delete workspace, delete account', <button type="button" className="row-danger">Remove member</button>],
    ['Icon button', 'theme.css .icon-button', 'Notifications, sidebar toggle, navigation menu',
      <><button type="button" className="icon-button" aria-label="Notifications example"><Icon name="♧" size={17} /></button> <button type="button" className="icon-button" aria-label="Menu example"><Icon name="menu" size={17} /></button></>],
    ['Icon', 'shell/Icon.jsx <Icon name size>', 'Sidebar, buttons, empty states, loading states',
      <>{['◉', '▦', '☻', '⚙', 'shield', '◷'].map(name => <span key={name} className="ds-icon"><Icon name={name} size={20} /></span>)}</>],
    ['Brand mark', 'components/BrandMark.jsx · shell/AppBrand.jsx', 'Public nav, footer, app sidebar, sign-in', <AppBrand />],
    ['Text field and select', 'theme.css input, select, textarea', 'Every form: sign-up, tasks, roles, invitations, analytics filters',
      <div className="ds-form"><label>Task title<input placeholder="What needs to happen next?" /></label><label>Status<select defaultValue="To do"><option>To do</option><option>In progress</option><option>Done</option></select></label></div>],
    ['Eyebrow and page header', 'screens/work/ui.jsx <PageHead> · .eyebrow', 'Top of every signed-in page',
      <div className="ds-scale"><PageHead kicker="ANALYTICS" title="Workload at a glance" sub="Live numbers from your workspace." /></div>],
    ['Panel', 'theme.css .panel', 'Dashboards, settings, roles, assistant, analytics cards',
      <section className="panel ds-panel"><span className="eyebrow">TASKS</span><h3>8 tasks</h3><p>Panels group one topic with an eyebrow and a title.</p></section>],
    ['Metric tile', 'theme.css .metric-tile · spaces.css .metric-grid', 'Team dashboard, analytics totals',
      <div className="metric-grid"><div className="metric-tile"><strong>11</strong><small>Tasks created</small></div><div className="metric-tile"><strong>3</strong><small>Completed</small></div><div className="metric-tile"><strong>27%</strong><small>Completion</small></div></div>],
    ['Status chip', 'theme.css .status-chip · screens/work/ui.jsx <PresenceChip>', 'Friends online status, service status page',
      <><PresenceChip online /> <PresenceChip online={false} /> <span className="status-chip bad"><i />Down</span></>],
    ['Task status pill', 'spaces.css .status-pill · screens/work/ui.jsx <StatusPill>', 'Task lists, project boards, dashboards',
      <>{['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'CANCELLED'].map(code => <span key={code}><StatusPill value={code} /> </span>)}</>],
    ['Progress bar', 'spaces.css .bar-track / .bar-fill · screens/team/charts.jsx', 'Analytics workload and project progress',
      <div className="bar-list"><div className="bar-row"><span className="bar-label"><b>Launch week</b><small>3 open · 2 completed</small></span><span className="bar-track"><span className="bar-fill bar-done" style={{ width: '40%' }} /><span className="bar-fill bar-open" style={{ width: '60%' }} /></span><span className="bar-value">5</span></div></div>],
    ['Empty state', 'theme.css .panel-empty · screens/work/ui.jsx <EmptyPage>', 'Empty task lists, no workspaces, no notifications',
      <p className="panel-empty">No tasks yet. Add the first clear next step from a project.</p>],
    ['Loading and retry', 'screens/work/ui.jsx <Loading> · <RetryPanel>', 'Every page that waits for the API',
      <><Loading>Loading your workspace…</Loading><RetryPanel title="Tasks could not load" message="Check your connection, then try again." onRetry={toast} /></>],
    ['Toast', 'shell notice(text) · theme.css #toast', 'Confirmation after saving, inviting, deleting', <button type="button" className="ghost-button" onClick={toast}>Show a toast</button>],
    ['Tabs', 'landing.css .lp-tab · public/Landing.jsx', 'Landing page views; same pattern for view switches',
      <div className="lp-tabs ds-tabs"><button type="button" className="lp-tab on">Board</button><button type="button" className="lp-tab">List</button><button type="button" className="lp-tab">Calendar</button></div>],
    ['Avatar', 'screens/work/ui.jsx <Avatar> · app.css .tf-av', 'Task rows, board cards, member cards, friends, workload',
      <span className="ds-row">{['Maya Rivera', 'Sam Okafor', 'Lina Haddad', 'Theo Brandt', 'Unassigned'].map(name => <Avatar key={name} name={name} />)}</span>],
    ['Due-date chip', 'screens/work/ui.jsx <Due> · app.css .tf-due', 'Task rows, board cards, task editor, My tasks',
      <span className="ds-row">{[[-2, 'TODO'], [0, 'TODO'], [3, 'IN_PROGRESS'], [-1, 'DONE']].map(([offset, status]) => <Due key={offset} task={{ dueAt: day(offset), status }} />)}<Due task={{}} /></span>],
    ['Priority flag', 'screens/work/ui.jsx <Priority> · app.css .tf-pri', 'Task rows, board cards, task editor',
      <span className="ds-row">{['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map(code => <Priority key={code} value={code} />)}</span>],
    ['Progress ring', 'screens/work/ui.jsx <Ring> · app.css .tf-ring', 'Project header, project cards, dashboards',
      <span className="ds-row">{[12, 48, 100].map(percent => <Ring key={percent} percent={percent} size={52} />)}</span>],
    ['KPI tile', 'screens/work/ui.jsx <Kpi> · app.css .tf-kpi', 'Personal and team dashboards',
      <div className="tf-kpis ds-kpis"><Kpi icon="▤" label="Open tasks" value={11} note="4 due this week" /><Kpi icon="⚑" label="Overdue" value={2} note="Needs attention" tone="danger" /></div>],
    ['Board card', 'screens/work/ProjectDetail.jsx <BoardCard> · app.css .tf-card', 'Project board (drag between columns)',
      <div className="ds-board-card"><BoardCard task={{ id: 'ds', title: 'Write the launch announcement', description: 'Short post for the blog and the newsletter.', priority: 'HIGH', dueAt: day(2), status: 'TODO', assigneeId: 'm1' }} workspace={DEMO_WORKSPACE} /></div>],
    ['Add-task bar', 'screens/work/ui.jsx <AddBar> · app.css .tf-addbar', 'Project page, team dashboard, calendar',
      <div className="app-shell ds-shell"><div className="app-content"><AddBar initialDue={localDayKey(new Date())} onAdd={() => { act('notice', 'This example does not save.'); return false; }} /></div></div>],
    ['Brainy guide', 'screens/manage/parts.jsx <Guide> · app.css .tf-guide', 'Invite, roles, API tokens, settings, create a space',
      <Guide pose="point" kicker="HOW IT WORKS" title="Three quiet steps" steps={[['Create', 'Choose who and what role.'], ['Share', 'Send the one-time token.'], ['Join', 'They paste it and land here.']]} />],
    ['Doodle footer', 'public/Footer.jsx <Footer> · landing.css .tfd-*', 'Landing, legal pages, status, design system',
      <p className="ds-note">The footer at the bottom of this page: a brush-ink wordmark with Brainy and his crew on the letters, drifting doodles, link columns, two pill buttons and a bottom bar.</p>],
    ['Brainy (mascot)', 'components/Brainy.jsx <Brainy pose prop>', 'Landing, sign-in, guides, assistant, goals',
      <div className="ds-brainy">{['wave', 'think', 'point', 'write', 'run'].map(pose => <Brainy key={pose} pose={pose} prop={pose === 'write' ? 'pencil' : pose === 'run' ? 'flag' : ''} label={`Brainy, ${pose} pose`} />)}</div>],
  ];
}

const slug = name => `ds-${name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '')}`;

export default function DesignSystem({ page }) {
  const list = components();
  return <PublicFrame page={page}><main className="ds-page"><span className="eyebrow">TASKFLOW DESIGN SYSTEM</span><h1>One palette, one type scale, <em>{list.length} reusable components</em></h1>
    <p className="ds-lead">Every colour comes from a token in <code>theme.css</code>, so every component shares one palette. Each example below is the real React component the app uses.</p>
    <p className="ds-credit">Designed by <b>Abdelmoula</b>. Built by Youssef.</p>
    <nav className="ds-toc" aria-label="Design system sections">{[['ds-colour', 'Colour'], ['ds-type', 'Typography'], ['ds-icons', 'Icons'], ['ds-components', 'Components']].map(([id, label]) =>
      <a key={id} href={`#${id}`} onClick={event => { event.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }}>{label}</a>)}</nav>
    <section className="ds-section" id="ds-colour"><h2>Colour</h2><div className="ds-swatches">{TOKENS.map(([token, use]) => <figure key={token}><span style={{ background: `var(${token})` }} /><figcaption><code>{token}</code><small>{use}</small></figcaption></figure>)}</div></section>
    <section className="ds-section" id="ds-type"><h2>Typography</h2><div className="ds-type">
      <div><small>Display · Manrope 800</small><p className="ds-display">Plan, work, sync</p></div>
      <div><small>Note · Instrument Serif italic</small><p className="lp-note">Fewer tools, fewer headaches</p></div>
      <div><small>Body · DM Sans 400 / 700</small><p>One workspace for your projects, your tasks and <b>the people who carry them</b>.</p></div>
      <div><small>Eyebrow · DM Sans 800, spaced capitals</small><p><span className="eyebrow">TEAM WORKSPACE</span></p></div></div></section>
    <section className="ds-section" id="ds-icons"><h2>Icons</h2><p className="ds-lead">{ICONS.length} line icons drawn on a 24 px grid, all from <code>&lt;Icon&gt;</code>.</p>
      <div className="ds-icons">{ICONS.map(name => <span key={name} className="ds-icon" title={name}><Icon name={name} size={22} /></span>)}</div></section>
    <section className="ds-section" id="ds-components"><h2>Components</h2><div className="ds-grid">{list.map(([name, where, reuse, demo], index) => <article key={name} className="ds-card" id={slug(name)}>
      <header><span className="ds-num">{String(index + 1).padStart(2, '0')}</span><h3>{name}</h3></header><div className="ds-demo">{demo}</div>
      <dl><dt>Defined in</dt><dd><code>{where}</code></dd><dt>Reused in</dt><dd>{reuse}</dd></dl></article>)}</div></section>
    <a className="under-link" href="#/home">← Back to home</a></main></PublicFrame>;
}
