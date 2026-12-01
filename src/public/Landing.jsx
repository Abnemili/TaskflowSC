import { useEffect, useState } from 'react';
import Brainy from '../components/Brainy';
import Demo from './Demo';
import Footer from './Footer';
import IsoMap, { Backdrop } from './IsoMap';
import PublicNav, { SectionLink, takePendingSection } from './PublicNav';

const USES = ['Sprint planning', 'Product launches', 'School projects', 'Hiring pipelines', 'Client work', 'Bug triage', 'Content calendars', 'Event planning', 'Research', 'Personal goals', 'Hackathons', 'Weekly team updates'];

const VIEWS = [
  ['board', 'Board', () => <div className="lp-board lp-board-sm"><div><h4>To do</h4><div className="lp-card"><b>User interviews</b><span className="lp-tag">Research</span></div></div>
    <div><h4>In progress</h4><div className="lp-card lp-card-hot"><b>Project brief</b><span className="lp-tag">Planning</span></div></div>
    <div><h4>Done</h4><div className="lp-card lp-card-done"><b>Team kickoff</b><span className="lp-tag">Team</span></div></div></div>],
  ['list', 'List', () => <table className="lp-table"><tbody><tr><th>Task</th><th>Owner</th><th>Due</th><th>Status</th></tr>
    <tr><td>Draft the project plan</td><td>AM</td><td>Mon</td><td><span className="lp-pill">In review</span></td></tr>
    <tr><td>Assign launch roles</td><td>JK</td><td>Tue</td><td><span className="lp-pill lp-pill-dark">In progress</span></td></tr>
    <tr><td>Share weekly update</td><td>RS</td><td>Fri</td><td><span className="lp-pill">To do</span></td></tr></tbody></table>],
  ['calendar', 'Calendar', () => <div className="lp-cal">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, index) => <div key={day}><small>{day}</small>
    {index === 0 && <span>Kickoff</span>}{index === 2 && <span className="hot">Project review</span>}{index === 4 && <span>Retro</span>}</div>)}</div>],
  ['analytics', 'Analytics', () => <><div className="lp-bars">{[38, 62, 48, 80, 70, 92, 58].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>
    <p className="lp-caption">Tasks completed per day · updates live as your team works</p></>],
  ['chat', 'Chat', () => <div className="lp-chat"><p><b>AM</b>Draft is up, can someone review?</p><p className="me"><b>You</b>On it, adding comments now.</p><p><b>JK</b>I'll book the room for Friday.</p></div>],
  ['assistant', 'Assistant', () => <div className="lp-chat"><p className="me"><b>You</b>How long does an invitation last?</p><p><b>TaskFlow</b>An invitation lasts 24 hours.<span className="lp-source">Source · Workspaces and invitations</span></p></div>],
];

function Views() {
  const [active, setActive] = useState('board');
  return <div className="lp-views">
    <div className="lp-tabs" role="tablist" aria-label="TaskFlow views">{VIEWS.map(([id, name]) => <button key={id} type="button" role="tab" className={`lp-tab${active === id ? ' on' : ''}`}
      aria-selected={active === id} onClick={() => setActive(id)}>{name}</button>)}</div>
    {VIEWS.map(([id, , View]) => <div key={id} className="lp-view" hidden={active !== id}><View /></div>)}
    <div className="lp-view-notes"><span>Same tasks, any view</span><span>Updates for everyone at once</span><span>Free to start</span></div>
  </div>;
}

function ModeSwitch() {
  const [owner, setOwner] = useState(true);
  return <div className="lp-mode" data-lp-mode={owner ? 'owner' : 'member'}>
    <div className="lp-mode-card"><div className="lp-mode-owner"><b>Workspace settings</b><span>Roles &amp; access</span><span>API tokens</span><span>Analytics</span><span>Invite people</span></div>
      <div className="lp-mode-member"><b>My work today</b><span>Review landing copy · due today</span><span>Reply in #launch</span><span>Ask the assistant</span></div></div>
    <button type="button" className="lp-switch" aria-pressed={owner} onClick={() => setOwner(value => !value)}><i /><span>{owner ? 'Owner view' : 'Member view'}</span></button>
  </div>;
}

export default function Landing({ page }) {
  useEffect(() => {
    const section = takePendingSection();
    // No cleanup: taking the section empties it, so a second run has nothing to do.
    if (section) setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' }), 80);
  }, []);
  const signed = Boolean(page.username);
  const start = signed ? '#/spaces' : '/signup', startLabel = signed ? 'Open your workspace' : 'Get started';
  return <>
    <PublicNav page={page} />
    <main className="lp"><Backdrop />
      <section className="lp-hero" id="top">
        <div className="lp-hero-text">
          <h1>Where your team plans, works and stays in sync</h1>
          <p className="lp-lead">Workspaces for your team, projects for your plans, and tasks everyone can see move, with chat, live analytics and an assistant that knows your docs.</p>
          <div className="lp-actions"><a className="button" href={start}>{startLabel}</a><SectionLink to="platform" className="ghost-button lp-ghost">See how it works</SectionLink></div>
          <p className="lp-note lp-hero-note">Fewer tools,<br />fewer headaches<small>Brainy, chief planning officer</small></p>
        </div>
        <div className="lp-hero-media">
          <SectionLink to="views" className="lp-announce"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h4l2 5 4-12 2 7h4" /></svg>New: analytics that refresh live while your team works <span>→</span></SectionLink>
          <figure className="lp-media"><Demo /></figure>
        </div>
      </section>

      <section className="lp-section lp-scatter" id="platform">
        <h2>Instead of every team and every machine keeping its work in a different place…</h2>
        <IsoMap />
        <h2>…bring everyone and everything into one shared workspace</h2>
        <div className="lp-teams">{['Product', 'Engineering', 'Design', 'Marketing', 'Operations'].map(team => <span key={team}>{team}</span>)}</div>
        <div className="lp-hub"><span className="lp-logo-dot">T</span><b>Your TaskFlow workspace</b><small>Projects · tasks · people · chat · analytics</small></div>
      </section>

      <section className="lp-section"><blockquote className="lp-quote"><p>I used to keep the whole plan in my head. Now my head is free for the <b>actual thinking</b>, and the team can see where every project stands.</p>
        <footer><Brainy pose="think" label="Brainy thinking" /><span><b>Brainy</b><em>A brain with glasses</em></span></footer></blockquote></section>

      <section className="lp-band lp-band-steel" id="solutions">
        <h2>One workspace,<br />any kind of team work</h2>
        <div className="lp-chips">{USES.map(name => <span key={name}>{name}</span>)}</div>
        <a className="lp-band-button" href={start}>Create a workspace</a>
      </section>

      <section className="lp-section lp-build">
        <h2>Shaped around how your team really works</h2>
        <div className="lp-build-row">
          <div className="lp-mascot"><Brainy pose="write" prop="pencil" label="Brainy planning with a pencil" /><p className="lp-note">Deep down, you're a planner, aren't you?</p></div>
          <div className="lp-blueprint"><h3>Launch week</h3><ol><li><span>1</span>Create a workspace and a project</li><li><span>2</span>Split it into tasks with owners and due dates</li><li><span>3</span>Invite the team with the right roles</li><li><span>4</span>Move cards on the board and watch analytics update</li></ol></div>
        </div>
      </section>

      <section className="lp-section" id="views">
        <Views />
        <div className="lp-trio">
          <article><h3>Roles that fit</h3><p>Owners, contributors and viewers, or custom roles with exactly the permissions you choose.</p></article>
          <article><h3>Never miss a change</h3><p>Live notifications when tasks, projects or members change, plus friend requests and new chat messages.</p></article>
          <article><h3>Connect your tools</h3><p>A documented public API with scoped access tokens that expire, so scripts and other apps can read and update your projects and tasks.</p></article>
        </div>
      </section>

      <section className="lp-section lp-simple"><h2>Powerful for owners, <em>simple for everyone else</em></h2><ModeSwitch /></section>

      <section className="lp-section lp-ai">
        <div className="lp-ai-row"><div><h2>An assistant that <em>actually read the manual</em></h2><p className="lp-lead">Ask questions about TaskFlow and your team's documents. Answers come from your sources, list where they came from, and say so when they don't know.</p></div>
          <div className="lp-ai-card"><div className="lp-chat"><p className="me"><b>You</b>Who can see our analytics?</p><p><b>TaskFlow</b>Only the workspace owner can see the analytics dashboard and export its reports.<span className="lp-source">Source · Analytics dashboard</span></p></div>
            <Brainy pose="point" label="Brainy pointing" /></div></div>
      </section>

      <section className="lp-band lp-band-peach" id="pricing">
        <div className="lp-band-row"><div><h2>Not ready to bring the whole team?</h2><p>Start in your personal space with your own tasks and goals. Invite people when you're ready, or connect your scripts through the public API.</p>
          <a className="button" href={start}>{signed ? 'Open your workspace' : 'Start for free'} →</a></div>
          <pre className="lp-code"><code>{'curl $TASKFLOW_URL/api/public/v1/projects \\\n  -H "Authorization: Bearer $TASKFLOW_TOKEN"'}</code></pre></div>
      </section>

      <section className="lp-section lp-support">
        <h2>We've got your back</h2>
        <div className="lp-support-grid">
          <article><h3>Live status</h3><p>See at any time whether the app and its database are healthy.</p><a href="#/status">Open the status page →</a></article>
          <article className="lp-changelog"><h3>What's new</h3><p><b>Nov 2026:</b> live analytics with charts and filters, sources under every assistant answer, online status for friends.</p><p><b>Oct 2026:</b> roles you can edit, scoped API tokens, notifications for every change.</p></article>
          <article><h3>Your data, your call</h3><p>Everything runs over HTTPS, the assistant runs on our own server, and you can delete your account at any time.</p><a href="#/privacy">Read the privacy policy →</a></article>
        </div>
        <div className="lp-runner"><Brainy pose="run" prop="flag" label="Brainy running with a flag" /></div>
      </section>

      <section className="lp-final">
        <h2>The last task tool your team will switch to?</h2>
        <div className="lp-actions"><a className="button" href={start}>{startLabel}</a>{!signed && <a className="ghost-button lp-ghost" href="/login">Log in</a>}</div>
      </section>
    </main>
    <Footer signed={signed} />
  </>;
}
