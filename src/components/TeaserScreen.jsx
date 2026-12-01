import Brainy from './Brainy';
import { accountRules, normalizeEmail } from '../lib/validation';

// The screen beside the sign-in and sign-up forms. As the visitor fills a
// field, it teases what waits inside TaskFlow, using what they typed: their
// name on a dashboard, their email on a team list, a board while they pick a
// password. Everything shown is a real feature. It is decoration: the form
// carries all labels and errors, so this panel is hidden from screen readers.
const nameOk = (value) => /^[a-zA-Z0-9_-]{3,30}$/.test(value.trim());
const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value));

function short(text, max = 18) {
  const value = String(text || '').trim();
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function sceneFor({ signup, values, focus, last }) {
  const valid = {
    username: !signup || nameOk(values.username),
    email: emailOk(values.email),
    password: signup ? values.password.length >= accountRules.passwordMin : values.password.length > 0,
  };
  const all = valid.username && valid.email && valid.password;
  const field = focus || last;
  if (all && (!focus || focus === 'submit')) return { id: 'done', valid };
  if (field === 'username' && signup) return { id: 'username', valid };
  if (field === 'email') return { id: 'email', valid };
  if (field === 'password') return { id: 'password', valid };
  return { id: 'hello', valid };
}

function Dashboard({ name }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return <div className="tz-view">
    <div className="tz-row"><span className="tz-av">{(name || '?').slice(0, 1).toUpperCase()}</span><div><small>PERSONAL SPACE</small><b>{greeting}, {short(name) || 'you'}.</b></div></div>
    <div className="tz-kpis">
      <div><small>Assigned to you</small><b>3</b></div><div><small>Due this week</small><b>2</b></div><div className="ok"><small>Finished</small><b>5</b></div>
    </div>
    <ul className="tz-list"><li><i className="tz-check" />Write the launch post<span className="tz-chip late">Today</span></li><li><i className="tz-check" />Review pricing copy<span className="tz-chip">Thu</span></li><li><i className="tz-check done" />Pick the launch date<span className="tz-chip ok">Done</span></li></ul>
  </div>;
}

function Team({ who, email, signup }) {
  return <div className="tz-view">
    <div className="tz-row"><small>{signup ? 'TEAM WORKSPACE · MEMBERS' : 'YOUR WORKSPACES'}</small></div>
    <ul className="tz-people">
      <li className="me"><span className="tz-av">{(who || '?').slice(0, 1).toUpperCase()}</span><div><b>{short(who, 22) || 'You'}</b><small>{short(email, 28) || 'your@email'}</small></div><span className="tz-chip ok">● Online</span></li>
      <li><span className="tz-av b">S</span><div><b>sam_okafor</b><small>Contributor</small></div><span className="tz-chip">Offline</span></li>
      <li><span className="tz-av c">L</span><div><b>lina_h</b><small>Admin</small></div><span className="tz-chip ok">● Online</span></li>
    </ul>
    <div className="tz-chat"><p><b>lina_h</b> Moved the launch to Friday 🎉</p><p className="mine"><b>{short(who, 12) || 'you'}</b> On it!</p></div>
  </div>;
}

function Board({ moving, strength }) {
  return <div className="tz-view">
    <div className="tz-row"><small>PROJECT · LAUNCH WEEK</small><span className="tz-ring" /></div>
    {strength !== undefined && <div className="tz-meter"><span>Password</span><i><b style={{ width: `${Math.round(strength * 100)}%` }} className={strength >= 1 ? 'ok' : ''} /></i><span>{strength >= 1 ? 'Strong enough' : `${Math.round(strength * 100)}%`}</span></div>}
    <div className="tz-board">
      <div><small>To do</small><i /><i className="short" /></div>
      <div><small>In progress</small><i className={moving ? 'fly' : ''} /><i className="short" /></div>
      <div><small>Done</small><i className="ok" /></div>
    </div>
  </div>;
}

function Assistant() {
  return <div className="tz-view">
    <div className="tz-row"><small>KNOWLEDGE ASSISTANT</small></div>
    <div className="tz-chat ask"><p className="mine">How long does an invitation last?</p><p>Invitations expire after 24 hours. <sup>1</sup></p><small className="tz-source">1 · User guide: workspaces and invitations</small></div>
  </div>;
}

export default function TeaserScreen({ signup, values, focus, last }) {
  const scene = sceneFor({ signup, values, focus, last });
  const name = signup ? values.username.trim() : normalizeEmail(values.email).split('@')[0];
  const fields = signup ? ['username', 'email', 'password'] : ['email', 'password'];
  const left = Math.max(0, accountRules.passwordMin - values.password.length);

  const copy = {
    hello: [signup ? 'Hi! Fill in the form and I’ll give you a peek inside.' : 'Welcome back. Your space kept your seat warm.', 'wave', ''],
    username: [nameOk(values.username) ? `Nice to meet you, ${short(name)}. Your dashboard already says hi.` : 'Pick a username: letters, numbers, _ or -.', 'point', ''],
    email: [signup
      ? (emailOk(values.email) ? `Teammates can now invite ${short(values.email, 26)} to their workspace.` : 'Your email is how teammates invite you.')
      : (emailOk(values.email) ? `Hey ${short(name)}! Your board, chat and assistant are right where you left them.` : 'Which email do you sign in with?'), 'point', ''],
    password: [signup
      ? (left ? `${left} more character${left === 1 ? '' : 's'}. I only ever keep a scrambled hash of it.` : 'Strong enough. Your first board is waiting.')
      : 'Almost there. Your board is one click away.', signup && !left ? 'cheer' : 'write', signup && !left ? 'check' : 'pencil'],
    done: [signup ? 'All set! Create your account and I’ll show you around.' : 'Ready when you are. Press Sign in.', 'think', ''],
  }[scene.id];

  const view = scene.id === 'username' ? <Dashboard name={name} />
    : scene.id === 'email' ? <Team who={name} email={normalizeEmail(values.email)} signup={signup} />
    : scene.id === 'password' ? <Board moving={signup ? !left : values.password.length > 0} strength={signup ? Math.min(1, values.password.length / accountRules.passwordMin) : undefined} />
    : scene.id === 'done' ? <Assistant />
    : <Dashboard name="" />;

  return <aside className="teaser" aria-hidden="true">
    <div className="tz-window">
      <div className="tz-bar"><i /><i /><i /><span>taskflow.app</span>
        <ol className="tz-steps">{fields.map((field) => <li key={field} className={scene.valid[field] ? 'ok' : focus === field ? 'on' : ''} />)}</ol>
      </div>
      <div className="tz-screen" key={scene.id}>{view}</div>
    </div>
    <div className="tz-guide">
      <p className="tz-bubble" key={copy[0]}>{copy[0]}</p>
      <Brainy pose={copy[1]} prop={copy[2]} className="tz-brainy" />
    </div>
  </aside>;
}
