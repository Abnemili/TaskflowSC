import { useEffect, useRef } from 'react';

// The account pages' background: a square grid like a typographer's layout
// sheet, six guide lines that draw themselves in, and specks of ink rising
// slowly. The specks take their colour from the --accent token, so they follow
// the theme. Nothing moves when the visitor prefers reduced motion, and the
// animation sleeps while the tab is hidden.
export default function AuthBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let specks = [];
    let frame = 0;
    let tick = 0;
    let colour = '';

    const readColour = () => { colour = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || 'gray'; };
    const make = (anywhere) => ({
      x: Math.random() * canvas.width,
      y: anywhere ? Math.random() * canvas.height : canvas.height + Math.random() * 40,
      speed: Math.random() * 0.25 + 0.05,
      alpha: Math.random() * 0.35 + 0.15,
    });
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      specks = Array.from({ length: Math.floor((canvas.width * canvas.height) / 14000) }, () => make(true));
    };
    const draw = () => {
      if (tick++ % 90 === 0) readColour();
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = colour;
      for (const speck of specks) {
        if (!still) speck.y -= speck.speed;
        if (speck.y < 0) Object.assign(speck, make(false));
        context.globalAlpha = speck.alpha;
        context.fillRect(speck.x, speck.y, 1, 2.6);
      }
      context.globalAlpha = 1;
      if (!still && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const wake = () => { if (!still && !document.hidden) { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); } };

    resize();
    readColour();
    draw();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', wake);
    };
  }, []);

  return <div className="auth-backdrop" aria-hidden="true">
    <div className="auth-grid" />
    <div className="auth-lines"><i className="h" /><i className="h" /><i className="h" /><i className="v" /><i className="v" /><i className="v" /></div>
    <canvas ref={canvasRef} className="auth-specks" />
    <span className="auth-glyph">Aa</span>
  </div>;
}
