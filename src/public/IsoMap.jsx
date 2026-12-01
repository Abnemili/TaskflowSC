import Brainy from '../components/Brainy';

// An isometric drawing of the places a team's work gets scattered across
// (company towers, server farms, machine works, meeting tables, inbox piles),
// joined by tangled cables. Built from boxes and coloured by theme tokens.
// Each part is [depth, element]; parts are drawn back to front.
const K = 1.5;
const num = n => n.toFixed(1);
const pts = list => list.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');
const tile = (ox, oy) => (x, y, z = 0) => [ox + (x - y) * 0.866 * K, oy + (x + y) * 0.5 * K - z * K];
const Face = ({ list, cls }) => <polygon className={cls} points={pts(list)} />;
const Line = ({ a, b, cls = 'iso-line' }) => <path className={cls} d={`M${num(a[0])},${num(a[1])} L${num(b[0])},${num(b[1])}`} />;

// A box with its three visible faces: top, front-left (y + d), front-right (x + w).
function boxShape(p, x, y, z, w, d, h, tone) {
  return <g className={`iso iso-${tone}`}>
    <Face cls="l" list={[p(x, y + d, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x, y + d, z + h)]} />
    <Face cls="r" list={[p(x + w, y, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x + w, y, z + h)]} />
    <Face cls="t" list={[p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h)]} />
  </g>;
}
const box = (p, x, y, z, w, d, h, tone) => [x + y, boxShape(p, x, y, z, w, d, h, tone)];
function windows(p, x, y, w, d, h) {
  const out = [];
  for (let z = 9; z < h - 4; z += 9) {
    for (let i = x + 4; i + 3 < x + w - 1; i += 7) out.push(<Line key={`a${z}-${i}`} cls="iso-win" a={p(i, y + d, z)} b={p(i + 3, y + d, z)} />);
    for (let j = y + 4; j + 3 < y + d - 1; j += 7) out.push(<Line key={`b${z}-${j}`} cls="iso-win" a={p(x + w, j, z)} b={p(x + w, j + 3, z)} />);
  }
  return [x + y + 0.5, <>{out}</>];
}
function tree(p, x, y, s = 1) {
  const top = p(x, y, 13 * s);
  return [x + y + 0.4, <><Line cls="iso-trunk" a={p(x, y, 0)} b={p(x, y, 8 * s)} /><circle className="iso-leaf" cx={num(top[0])} cy={num(top[1])} r={num(8 * s)} /></>];
}
function person(p, x, y, z = 0, glasses = false) {
  const hip = p(x, y, z + 10), neck = p(x, y, z + 20), head = p(x, y, z + 25), foot = p(x, y, z);
  return [x + y + 0.3, <g className="iso-person"><Line a={hip} b={neck} /><Line a={hip} b={[foot[0] - 4, foot[1]]} /><Line a={hip} b={[foot[0] + 4, foot[1]]} />
    <Line a={[neck[0], neck[1] + 2]} b={[neck[0] - 6, neck[1] + 10]} /><Line a={[neck[0], neck[1] + 2]} b={[neck[0] + 6, neck[1] + 9]} />
    <circle className="iso-head" cx={num(head[0])} cy={num(head[1])} r="6" />{glasses && <path className="iso-glasses" d={`M${num(head[0] - 5)},${num(head[1])} h10`} />}</g>];
}
const draw = items => items.sort((a, b) => a[0] - b[0]).map(([, element], index) => <g key={index}>{element}</g>);

function serverRacks(p) {
  const list = [];
  for (let i = 0; i < 3; i += 1) for (let j = 0; j < 2; j += 1) {
    const x = 10 + i * 28, y = 12 + j * 42, lights = [];
    list.push(box(p, x, y, 0, 16, 30, 40, 'rack'));
    for (let z = 8; z < 38; z += 8) for (let k = 0; k < 2; k += 1) {
      const c = p(x + 4 + k * 7, y + 30, z);
      lights.push(<circle key={`${z}-${k}`} className={`iso-led${(i + j + z / 8 + k) % 3 ? '' : ' iso-led-off'}`} cx={num(c[0])} cy={num(c[1])} r="1.9" />);
    }
    list.push([x + y + 0.5, <>{lights}</>]);
  }
  return list;
}

function machineMills(p) {
  const list = [box(p, 12, 30, 0, 56, 40, 26, 'peach'), windows(p, 12, 30, 56, 40, 26)];
  for (let k = 0; k < 4; k += 1) {
    const a = 12 + k * 14, b = a + 14;
    list.push([42.6 + k * 0.01, <g className="iso iso-paper"><Face cls="l" list={[p(a, 70, 26), p(b, 70, 26), p(b, 70, 38)]} />
      <Face cls="r iso-glass-face" list={[p(b, 30, 26), p(b, 70, 26), p(b, 70, 38), p(b, 30, 38)]} /><Face cls="t" list={[p(a, 30, 26), p(b, 30, 38), p(b, 70, 38), p(a, 70, 26)]} /></g>]);
  }
  list.push(box(p, 76, 14, 0, 9, 9, 72, 'steel'), box(p, 78, 34, 0, 9, 9, 58, 'steel'));
  const s1 = p(80, 18, 82), s2 = p(82, 38, 68);
  list.push([300, <>{[[s1, 9], [[s1[0] + 10, s1[1] - 16], 12], [[s1[0] + 26, s1[1] - 30], 15], [s2, 8], [[s2[0] + 12, s2[1] - 14], 11]].map(([c, r], index) =>
    <circle key={index} className="iso-smoke" cx={num(c[0])} cy={num(c[1])} r={r} />)}</>]);
  list.push(box(p, 18, 80, 0, 56, 9, 6, 'rack'), box(p, 24, 81, 6, 9, 7, 7, 'tan'), box(p, 44, 81, 6, 9, 7, 7, 'tan'), box(p, 62, 81, 6, 9, 7, 7, 'tan'));
  const g = p(86, 84, 18);
  list.push([400, <g className="iso-gear">{Array.from({ length: 8 }, (_, i) => <rect key={i} x={num(g[0] - 3)} y={num(g[1] - 17)} width="6" height="7" rx="1.5" transform={`rotate(${i * 45} ${num(g[0])} ${num(g[1])})`} />)}
    <circle cx={num(g[0])} cy={num(g[1])} r="12" /><circle className="iso-gear-hole" cx={num(g[0])} cy={num(g[1])} r="4" /></g>]);
  return list;
}

function meetingTables(p) {
  return [
    [10, <><g className="iso iso-paper"><Face cls="l" list={[p(12, 10, 10), p(46, 10, 10), p(46, 10, 34), p(12, 10, 34)]} /></g>
      <Line cls="iso-ink" a={p(16, 10, 28)} b={p(36, 10, 28)} /><Line cls="iso-ink" a={p(16, 10, 22)} b={p(40, 10, 22)} /><Line cls="iso-ink" a={p(16, 10, 16)} b={p(30, 10, 16)} />
      <Line a={p(14, 10, 0)} b={p(14, 10, 10)} /><Line a={p(44, 10, 0)} b={p(44, 10, 10)} /></>],
    box(p, 30, 34, 0, 3, 3, 12, 'rack'), box(p, 66, 34, 0, 3, 3, 12, 'rack'), box(p, 30, 62, 0, 3, 3, 12, 'rack'), box(p, 66, 62, 0, 3, 3, 12, 'rack'),
    [99, boxShape(p, 28, 32, 12, 44, 34, 3, 'wood')],
    [99.2, <>{boxShape(p, 36, 38, 15, 11, 8, 1.5, 'rack')}{boxShape(p, 54, 50, 15, 11, 8, 1.5, 'rack')}{boxShape(p, 40, 54, 15, 9, 7, 0.6, 'paper')}</>],
    person(p, 50, 22), person(p, 20, 50, 0, true), person(p, 82, 46), person(p, 50, 80, 0, true), person(p, 78, 74),
    tree(p, 88, 10, 0.8), tree(p, 8, 86, 0.8),
  ];
}

function inboxPiles(p) {
  const list = [];
  for (const [x, y, n] of [[14, 14, 9], [52, 12, 6], [18, 56, 5], [56, 54, 12]]) {
    const sheets = [];
    for (let k = 0; k < n; k += 1) sheets.push(<g key={k}>{boxShape(p, x + (k % 2 ? 1.5 : -1), y + (k % 3 ? 0 : 1.5), k * 3, 22, 15, 3, 'paper')}</g>);
    const top = n * 3, a = p(x, y, top), m = p(x + 11, y + 7.5, top), b = p(x + 22, y, top);
    list.push([x + y, <>{sheets}<path className="iso-line" d={`M${num(a[0])},${num(a[1])} L${num(m[0])},${num(m[1])} L${num(b[0])},${num(b[1])}`} /></>]);
  }
  list.push(box(p, 84, 30, 0, 3, 3, 22, 'rack'), box(p, 80, 26, 22, 11, 9, 9, 'peach'),
    [200, <><Line cls="iso-flag-pole" a={p(91, 30, 31)} b={p(91, 30, 42)} /><polygon className="iso-flag" points={pts([p(91, 30, 42), p(91, 38, 38), p(91, 30, 34)])} /></>]);
  return list;
}

const PLACES = [
  { ox: 270, oy: 190, tone: 'tan', label: ['Boardroom', 'Heights'], lx: -120, ly: 205, items: p => [
    box(p, 10, 12, 0, 24, 24, 76, 'steel'), windows(p, 10, 12, 24, 24, 76), [36, <Line a={p(22, 24, 76)} b={p(22, 24, 92)} />],
    box(p, 48, 10, 0, 30, 22, 50, 'paper'), windows(p, 48, 10, 30, 22, 50),
    box(p, 12, 54, 0, 28, 26, 34, 'peach'), windows(p, 12, 54, 28, 26, 34),
    box(p, 56, 54, 0, 26, 28, 20, 'rose'), windows(p, 56, 54, 26, 28, 20),
    tree(p, 88, 20), tree(p, 90, 40, 0.8), tree(p, 46, 88, 0.9), tree(p, 6, 90, 0.8)] },
  { ox: 610, oy: 150, tone: 'sand', label: ['Server', 'Swamps'], lx: 150, ly: 30, items: serverRacks },
  { ox: 950, oy: 180, tone: 'rose', label: ['Machine', 'Mills'], lx: 70, ly: 215, items: machineMills },
  { ox: 440, oy: 460, tone: 'peach', label: ['Meeting-table', 'Islands'], lx: -190, ly: 150, items: meetingTables },
  { ox: 800, oy: 470, tone: 'steel', label: ['Inbox', 'Mountains'], lx: 190, ly: 150, items: inboxPiles },
];

function Cable({ a, b, sag }) {
  return <><path className="iso-wire" d={`M${num(a[0])},${num(a[1])} C${num(a[0] + 40)},${num(a[1] + sag)} ${num(b[0] - 40)},${num(b[1] + sag)} ${num(b[0])},${num(b[1])}`} />
    <circle className="iso-plug" cx={num(a[0])} cy={num(a[1])} r="4" /><circle className="iso-plug" cx={num(b[0])} cy={num(b[1])} r="4" /></>;
}

export default function IsoMap() {
  const corner = (place, x, y) => tile(place.ox, place.oy)(x, y, -6);
  const [t1, t2, t3, t4, t5] = PLACES;
  return <div className="lp-map"><div className="lp-map-mascot"><Brainy pose="point" label="Brainy pointing at the map" /></div>
    <svg viewBox="0 0 1200 760" role="img" aria-label="A map of scattered work: boardroom towers, server swamps, machine mills, meeting tables and inbox mountains, tangled together with cables">
      <defs><radialGradient id="lp-shadow-grad"><stop offset="0" className="iso-shadow-in" /><stop offset="1" className="iso-shadow-out" /></radialGradient></defs>
      {PLACES.map((place, index) => { const [sx, sy] = tile(place.ox, place.oy)(50, 50, 0); return <ellipse key={index} className="iso-shadow" cx={num(sx)} cy={num(sy + 40)} rx="200" ry="80" />; })}
      {PLACES.map((place, index) => {
        const p = tile(place.ox, place.oy), lx = place.ox + place.lx, ly = place.oy + place.ly;
        return <g key={index}>{draw([box(p, 0, 0, -12, 100, 100, 12, place.tone), ...place.items(p)])}
          <text className="iso-label" x={lx} y={ly} textAnchor="middle"><tspan x={lx}>{place.label[0]}</tspan><tspan x={lx} dy="1.05em">{place.label[1]}</tspan></text></g>;
      })}
      <Cable a={corner(t1, 100, 10)} b={corner(t2, 0, 100)} sag={70} /><Cable a={corner(t2, 100, 0)} b={corner(t3, 10, 100)} sag={60} />
      <Cable a={corner(t1, 90, 100)} b={corner(t4, 0, 70)} sag={80} /><Cable a={corner(t4, 100, 20)} b={corner(t5, 20, 100)} sag={50} />
      <Cable a={corner(t3, 60, 100)} b={corner(t5, 100, 30)} sag={90} />
    </svg></div>;
}

// The page background: an isometric lattice with lit cells and a few floating
// cubes on lattice vertices (x = 50% + i*26px, y = j*15px, i + j even), so
// they line up with the grid drawn in CSS. Seeded, so it is the same each visit.
function backdropCells() {
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tones = ['tan', 'rose', 'peach', 'steel', 'tan', 'rose'], cells = [];
  const cluster = (ci, cj, n, cubes = 0) => {
    for (let k = 0; k < n; k += 1) {
      const i = ci + Math.round((rand() - 0.5) * 8);
      let j = cj + Math.round((rand() - 0.5) * 10);
      if ((i + j) % 2) j += 1;
      cells.push([i, j, tones[Math.floor(rand() * tones.length)], k < cubes ? 'cube' : 'cell', (rand() * 6).toFixed(1)]);
    }
  };
  cluster(-31, 16, 7, 1); cluster(29, 6, 7, 2); cluster(-4, 2, 3); cluster(14, 52, 4, 1); cluster(-25, 46, 5, 1);
  for (let j = 90; j < 420; j += 38) { cluster(-28 + Math.round(rand() * 4), j, 4, rand() > 0.5 ? 1 : 0); cluster(26 + Math.round(rand() * 4), j + 18, 4, rand() > 0.6 ? 1 : 0); }
  return cells;
}
const CELLS = backdropCells();

export function Backdrop() {
  return <div className="lp-backdrop" aria-hidden="true">{CELLS.map(([i, j, tone, kind, delay], index) => <svg key={index} className={`lp-bd lp-bd-${kind} lp-bd-${tone}`} viewBox={`0 0 52 ${kind === 'cube' ? 60 : 30}`}
    style={{ left: `calc(50% + ${i * 26 - 26}px)`, top: `${j * 15 - (kind === 'cube' ? 22 : 0)}px`, animationDelay: `-${delay}s` }}>
    <path className="t" d="M26,0 L52,15 L26,30 L0,15 Z" />
    {kind === 'cube' && <><path className="l" d="M0,15 L26,30 L26,60 L0,45 Z" /><path className="r" d="M52,15 L26,30 L26,60 L52,45 Z" /></>}
  </svg>)}</div>;
}
