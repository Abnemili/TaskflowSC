// The product's stroke icons, drawn on a 24 px grid. They inherit currentColor,
// so they follow the theme.
const PATHS = {
  '◉': <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.6" /></>,
  '☷': <><path d="M4 6.5h16M4 12h16M4 17.5h10" /></>,
  '◇': <><path d="M12 3.5 20 12l-8 8.5L4 12z" /></>,
  '▦': <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>,
  '▥': <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M9.5 4.5v15" /></>,
  '▣': <><path d="M3.5 8A2.5 2.5 0 0 1 6 5.5h3.6l2 2.5H18A2.5 2.5 0 0 1 20.5 10.5v6A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5z" /></>,
  '☻': <><circle cx="9.2" cy="8.8" r="3.1" /><path d="M3.6 19.2c0-3.1 2.5-5.1 5.6-5.1s5.6 2 5.6 5.1" /><circle cx="17.2" cy="9.6" r="2.2" /></>,
  '▤': <><path d="M4 6.2h16v10.2H9.6L4.8 20z" /></>,
  '↗': <><path d="M4.5 16.5 10 11l3.4 3.4L20 7.5" /><path d="M15.4 7.5H20v4.6" /></>,
  '◌': <><rect x="5" y="6.4" width="14" height="11.4" rx="3.2" /><circle cx="9.8" cy="12.1" r="1.05" fill="currentColor" stroke="none" /><circle cx="14.2" cy="12.1" r="1.05" fill="currentColor" stroke="none" /></>,
  '⌕': <><circle cx="11" cy="11" r="6.4" /><path d="M15.8 15.8 20 20" /></>,
  '⚿': <><circle cx="8.4" cy="15.6" r="3.9" /><path d="M11.2 12.8 19 5M16 5h3v3" /></>,
  '◫': <><path d="M6 3.6h7.4L18.6 8.8v11.6H6z" /><path d="M13.2 3.8v5.2h5.2" /><path d="M9 13.2h6M9 16.6h4" /></>,
  'lock': <><rect x="4.8" y="10.4" width="14.4" height="9.4" rx="2.4" /><path d="M8.4 10.4V7.8a3.6 3.6 0 0 1 7.2 0v2.6" /></>,
  '♧': <><path d="M6.4 16.3v-4.4a5.6 5.6 0 0 1 11.2 0v4.4l1.4 2.4H5z" /><path d="M10 20.2a2.2 2.2 0 0 0 4 0" /></>,
  '◈': <><path d="M12 3.8 20.2 12 12 20.2 3.8 12z" /><path d="M12 8.4 15.6 12 12 15.6 8.4 12z" /></>,
  '⚑': <><path d="M6 3.5v17" /><path d="M6 4.6h11.4l-2.2 4 2.2 4H6z" /></>,
  '⚙': <><circle cx="12" cy="12" r="3.1" /><path d="M12 2.8v2.5m0 13.4v2.5M4.5 12h2.5m10 0h2.5M6.7 6.7l1.8 1.8m7 7 1.8 1.8m0-10.6-1.8 1.8m-7 7-1.8 1.8" /></>,
  'shield': <><path d="M12 3.1 19 5.9v5.3c0 4.2-2.8 7.5-7 9.6-4.2-2.1-7-5.4-7-9.6V5.9Z" /><path d="m9.1 11.9 2 2 3.8-3.8" /></>,
  '◷': <><circle cx="12" cy="12" r="8.4" /><path d="M12 7.4V12l3.2 2" /></>,
  '＋': <><path d="M12 5.2v13.6M5.2 12h13.6" /></>,
  'menu': <><path d="M4 7h16M4 12h16M4 17h16" /></>,
};

export default function Icon({ name, size = 16 }) {
  return <svg className="ic" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">{PATHS[name]}</svg>;
}
