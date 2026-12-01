import Brainy from '../components/Brainy';
import AppBrand from '../shell/AppBrand';

// TaskFlow doodle footer: the last page of a sketchbook. The wordmark in
// dry-brush ink, a crew of characters on the letters (Brainy, a sleepy alarm
// clock, a coffee mug, a sticky note with a tick, a paper plane) and doodles
// drifting down. SVG and CSS only, coloured by theme tokens (landing.css
// .tfd-*). Idea after "Doodle Crew Footer" by Kedhareswer Naidu (21st.dev,
// MIT); the drawing and characters are TaskFlow's own.
const Clock = () => <g className="tfd-guy tfd-clock"><path d="M-8,-4 L-12,0 M8,-4 L12,0" /><circle className="tfd-fill-paper" cx="0" cy="-28" r="22" />
  <path className="tfd-fill-accent" d="M-20,-46 a8,8 0 0 1 12,-6 z M20,-46 a8,8 0 0 0 -12,-6 z" />
  <path d="M0,-28 L0,-40 M0,-28 L9,-24" /><path className="tfd-thin" d="M-11,-18 q3,3 6,0 M5,-18 q3,3 6,0" />
  <text className="tfd-z" x="20" y="-56">z</text><text className="tfd-z tfd-z2" x="30" y="-70">z</text></g>;
const Mug = () => <g className="tfd-guy tfd-mug"><path d="M-14,0 L-14,-2 M14,0 L14,-2" /><rect className="tfd-fill-rose" x="-24" y="-52" width="48" height="50" rx="9" />
  <path d="M24,-42 c16,0 16,26 0,26" /><circle className="tfd-dot" cx="-9" cy="-30" r="2.6" /><circle className="tfd-dot" cx="7" cy="-30" r="2.6" />
  <path className="tfd-thin" d="M-6,-20 q5,5 10,0" /><path className="tfd-steam" d="M-10,-60 c-6,-8 6,-12 0,-22 M4,-60 c-6,-8 6,-12 0,-22" /></g>;
const Note = () => <g className="tfd-guy tfd-note"><path d="M-9,-8 L-12,0 M9,-8 L13,0" /><g transform="rotate(-6 0 -32)"><path className="tfd-fill-tan" d="M-26,-60 L26,-60 L26,-18 L14,-6 L-26,-6 Z" /><path d="M26,-18 L14,-18 L14,-6" />
  <circle className="tfd-dot" cx="-9" cy="-38" r="2.6" /><circle className="tfd-dot" cx="7" cy="-38" r="2.6" /><path className="tfd-thin" d="M-7,-28 q6,6 12,0" /></g>
  <path d="M-26,-30 L-46,-52" /><path className="tfd-tick" d="M-60,-58 l8,9 l14,-20" /></g>;
const Plane = () => <g className="tfd-guy tfd-plane"><path className="tfd-trail" d="M-150,40 C-110,0 -90,60 -50,24 S-20,-4 -6,4" />
  <path className="tfd-fill-paper" d="M0,0 L58,-26 L22,10 Z" /><path className="tfd-fill-accent" d="M22,10 L58,-26 L30,22 Z" /><path d="M22,10 L24,24" /></g>;

// Doodles drifting behind the wordmark: [shape, left %, delay s, duration s].
const DOODLES = [['star', 6, 0, 13], ['swirl', 15, 4, 16], ['check', 24, 9, 12], ['heart', 33, 2, 15], ['dot', 41, 7, 11], ['star', 49, 12, 14],
  ['squiggle', 57, 5, 17], ['check', 65, 1, 13], ['swirl', 73, 10, 15], ['heart', 81, 6, 12], ['squiggle', 89, 3, 16], ['dot', 95, 11, 14]];
const SHAPES = {
  star: <path d="M12,2 L14.5,9 L22,9.5 L16,14 L18,21.5 L12,17 L6,21.5 L8,14 L2,9.5 L9.5,9 Z" />,
  swirl: <path d="M12,12 m-1,0 a1,1 0 1 1 2,0 a3,3 0 1 1 -5,-2 a6,6 0 1 1 9,6" />,
  check: <path d="M4,13 L10,19 L21,5" />,
  heart: <path d="M12,20 C4,14 2,9 5,6 C8,3 11,5 12,8 C13,5 16,3 19,6 C22,9 20,14 12,20 Z" />,
  squiggle: <path d="M2,14 C5,6 8,22 12,12 S19,4 22,12" />,
  dot: <circle cx="12" cy="12" r="4" />,
};

function Wordmark() {
  return <svg className="tfd-word" viewBox="0 -130 1200 450" role="img" aria-label="taskflow, with Brainy and friends sitting on the letters">
    <defs><filter id="tfd-brush" x="-2%" y="-10%" width="104%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="wobble" />
      <feDisplacementMap in="SourceGraphic" in2="wobble" scale="6" xChannelSelector="R" yChannelSelector="G" result="ink" />
      <feTurbulence type="fractalNoise" baseFrequency="0.003 0.22" numOctaves="1" seed="9" result="bristles" />
      <feColorMatrix in="bristles" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.2 0 0 0 2.25" result="dry" />
      <feComposite in="ink" in2="dry" operator="in" /></filter></defs>
    <text className="tfd-letters" x="600" y="282" textAnchor="middle" textLength="1150" lengthAdjust="spacingAndGlyphs" filter="url(#tfd-brush)">taskflow<tspan className="tfd-period">.</tspan></text>
    <g className="tfd-shadows"><ellipse cx="201" cy="128" rx="30" ry="5" /><ellipse cx="344" cy="128" rx="24" ry="5" /><ellipse cx="695" cy="72" rx="26" ry="5" /><ellipse cx="810" cy="128" rx="30" ry="5" /></g>
    <g transform="translate(201 126)"><Mug /></g>
    <g transform="translate(344 126)"><Clock /></g>
    <g transform="translate(810 126)"><Note /></g>
    <g transform="translate(1010 -40)"><Plane /></g>
    <g className="tfd-brainy" transform="translate(652 -76) scale(.62)"><Brainy pose="wave" label="Brainy waving from the footer" x="0" y="0" width="170" height="240" /></g>
  </svg>;
}

export default function Footer({ signed }) {
  return <footer className="site-footer tfd">
    <div className="tfd-top">
      <div className="tfd-intro"><AppBrand /><p className="tfd-tagline">Make room for work that matters.</p><p className="tfd-sub">Tasks, projects, chat and a knowledge assistant, in one calm place.</p>
        <div className="tfd-pills">{signed ? <><a className="tfd-pill tfd-pill-solid" href="#/spaces">Open your workspace ↗</a><a className="tfd-pill" href="#/design">See the design system</a></>
          : <><a className="tfd-pill tfd-pill-solid" href="/signup">Start for free ↗</a><a className="tfd-pill" href="/login">Log in</a></>}</div></div>
      <nav className="tfd-cols footer-links" aria-label="Footer">
        <div><b>Product</b><a href="#/dashboard">Workspace</a><a href="#/projects">Projects</a><a href="#/analytics">Analytics</a><a href="#/assistant">Assistant</a></div>
        <div><b>Company</b><a href="#/status">Status</a><a href="#/design">Design system</a></div>
        <div><b>Explore</b>{signed ? <><a href="#/profile">My profile</a><a href="#/spaces">Open workspace</a></> : <><a href="/signup">Get started</a><a href="/login">Log in</a></>}</div>
      </nav>
    </div>
    <div className="tfd-stage">
      <div className="tfd-doodles" aria-hidden="true">{DOODLES.map(([shape, x, delay, duration], index) =>
        <span key={index} style={{ '--x': `${x}%`, '--d': `-${delay}s`, '--t': `${duration}s` }}><svg viewBox="0 0 24 24">{SHAPES[shape]}</svg></span>)}</div>
      <Wordmark />
    </div>
    <div className="tfd-bar"><small>© 2026 TaskFlow · Drawn and built by four students at 42.</small><span className="tfd-legal"><a href="#/privacy">Privacy</a><a href="#/terms">Terms</a></span></div>
  </footer>;
}
