// Brainy, the TaskFlow mascot, on the landing page, the account pages and the
// instruction pages. Colours come from the lp-* classes, so it uses the palette
// tokens.
const POSES = {
  wave: { arms: [[52, 136], [134, 76]], legs: [[62, 226], [98, 226]] },
  point: { arms: [[56, 138], [130, 96]], legs: [[64, 226], [96, 226]] },
  think: { arms: [[54, 140], [102, 78]], legs: [[66, 226], [94, 226]] },
  write: { arms: [[58, 138], [118, 118]], legs: [[64, 226], [96, 226]] },
  run: { arms: [[50, 84], [112, 128]], legs: [[52, 214], [116, 206]] },
  cheer: { arms: [[40, 70], [124, 70]], legs: [[60, 226], [100, 226]] },
};
const SHOULDER = [80, 100];
const HIP = [80, 154];
const line = (from, to) => `M${from[0]},${from[1]} L${to[0]},${to[1]}`;

// With a label it is a named image; without one it is decoration.
export default function Brainy({ pose = 'wave', prop = '', className = '', label = '', ...rest }) {
  const { arms, legs } = POSES[pose] || POSES.wave;
  const hand = arms[1];
  return <svg className={`lp-brainy ${className}`} viewBox="0 0 170 240" focusable="false" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} {...rest}>
    <g className="lp-ink">
      <path className="lp-brain" d="M48,62 C37,60 33,46 41,37 C38,25 50,15 61,19 C65,9 82,6 88,15 C98,8 113,14 113,27 C125,29 130,44 121,53 C128,63 118,76 105,72 C100,82 86,84 80,76 C72,84 57,82 55,72 C45,76 39,68 48,62 Z" />
      <path className="lp-thin" d="M80,16 C75,28 85,38 78,50 C74,58 83,66 80,76" />
      <path className="lp-thin" d="M53,34 C59,29 66,35 61,42 M97,28 C105,28 108,38 99,42 M63,58 C69,54 73,62 68,66 M100,56 C94,54 92,63 98,66 M46,48 C52,46 54,52 50,56 M112,44 C106,44 106,52 112,54" />
      <circle className="lp-glass" cx="68" cy="56" r="9" /><circle className="lp-glass" cx="94" cy="56" r="9" />
      <path className="lp-thin" d="M77,55 Q81,51 85,55 M59,54 L47,50 M103,54 L116,50" />
      <path d={[line([80, 77], HIP), line(SHOULDER, arms[0]), line(SHOULDER, arms[1]), line(HIP, legs[0]), line(HIP, legs[1])].join(' ')} />
      {prop === 'flag' && <><path d={`M${hand[0]},${hand[1]} L${hand[0]},${hand[1] - 58}`} /><path className="lp-fill-accent" d={`M${hand[0]},${hand[1] - 58} L${hand[0] + 30},${hand[1] - 48} L${hand[0]},${hand[1] - 38} Z`} /></>}
      {prop === 'pencil' && <><path d={`M${hand[0] - 4},${hand[1] + 6} L${hand[0] + 18},${hand[1] - 22}`} /><path className="lp-fill-accent" d={`M${hand[0] + 18},${hand[1] - 22} l5,-7 l-1,9 Z`} /></>}
      {prop === 'check' && <><rect className="lp-fill-paper" x={hand[0] - 6} y={hand[1] - 40} width="34" height="42" rx="4" /><path className="auth-tick" d={`M${hand[0] + 2},${hand[1] - 22} l6,6 l11,-14`} /></>}
      {prop === 'key' && <><circle className="lp-fill-accent" cx={hand[0] + 8} cy={hand[1] - 14} r="8" /><path d={`M${hand[0] + 14},${hand[1] - 8} l14,14 m-5,-5 l-5,5 m10,0 l-4,4`} /></>}
    </g>
  </svg>;
}
