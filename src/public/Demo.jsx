import { useEffect, useRef, useState } from 'react';
import Icon from '../shell/Icon';

// The hero "video": an animated product demo that loops like a clip. Sam drags
// a task to Done, then Maya drags one to In progress; the counts, the progress
// bar and a toast follow. Each beat adds one class and landing.css does the
// motion. It stops when the tab is hidden or reduced motion is on, and anyone
// can pause it.
export const BEATS = ['b-cursor', 'b-lift', 'b-move', 'b-drop', 'toast-b', 'a-cursor', 'a-lift', 'a-move', 'a-drop', 'toast-a', 'hold', 'hold2'];
const DUE = { 'Write release notes': 'Fri', 'Book the demo room': 'Thu', 'Prepare the FAQ': 'Mon', 'Fix the sign-up email': 'Today', 'Record the product tour': 'Wed', 'Pick the launch date': 'Done', 'Invite beta teams': 'Done', 'Write the brief': 'Done' };
const WHO = { MR: 'm', SO: 's', RL: 'r' };
const NAV = [['☷', 'My tasks'], ['▦', 'Team dashboard'], ['▥', 'Projects', 'on'], ['☻', 'Members'], ['◫', 'Chat'], ['↗', 'Analytics'], ['◈', 'Assistant']];

const Card = ({ cls = '', title, tag, who, tone = '' }) => <div className={`dm-card ${cls}`}><b>{title}</b>
  <span className="dm-meta"><span className={`dm-tag ${tone}`}>{tag}</span><span className="dm-due">{DUE[title] || ''}</span><span className={`dm-av dm-av-${WHO[who]}`}>{who[0]}</span></span></div>;
const Count = ({ from, to, cls }) => <em className={`dm-n ${cls}`}><i className="was">{from}</i><i className="now">{to}</i></em>;
const Cursor = ({ who, name }) => <span className={`dm-cursor dm-cursor-${who}`}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 1 L14 8 L8 9 L5 15 Z" /></svg><em>{name}</em></span>;

export default function Demo() {
  const root = useRef(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return undefined;
    let beat = 0, reset = null;
    const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setInterval(() => {
      const element = root.current;
      if (!element || reduce() || document.hidden) return;
      // Continue from the beats already shown after a pause.
      if (!beat) beat = BEATS.filter(name => element.classList.contains(name)).length;
      if (beat < BEATS.length) { element.classList.add(BEATS[beat]); beat += 1; return; }
      element.classList.add('dm-fade');
      reset = setTimeout(() => {
        element.classList.add('dm-instant'); BEATS.forEach(name => element.classList.remove(name));
        void element.offsetWidth; element.classList.remove('dm-instant', 'dm-fade');
      }, 450);
      beat = 0;
    }, 1100);
    return () => { clearInterval(timer); clearTimeout(reset); };
  }, [paused]);
  return <div className="lp-demo" ref={root} aria-label="Animated preview: teammates move tasks across a TaskFlow board and everyone sees it live">
    <div className="dm-chrome"><i /><i /><i /><span>taskflow · Launch week</span>
      <button type="button" className="dm-pause" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? 'Play' : 'Pause'}</button></div>
    <div className="dm-app">
      <aside className="dm-side" aria-label="Demo sidebar"><div className="dm-brand"><span className="lp-logo-dot">T</span>taskflow<span className="dm-dot">.</span></div>
        <div className="dm-ws"><span>LT</span><b>Launch team<small>Owner</small></b></div>
        {NAV.map(([icon, label, on]) => <a key={label} className={on || ''}><Icon name={icon} size={13} />{label}</a>)}
        <div className="dm-me"><span className="dm-av dm-av-m">M</span>maya<i className="dm-online" /></div></aside>
      <div className="dm-main">
        <div className="dm-top"><span>Launch team / <b>Launch week</b></span><span className="dm-top-r"><span className="dm-live"><i />Live</span>
          <span className="dm-bell"><Icon name="◉" size={13} /><em className="dm-badge">2</em></span>
          <span className="dm-avs"><span className="dm-av dm-av-m">M</span><span className="dm-av dm-av-s">S</span><span className="dm-av dm-av-r">R</span></span></span></div>
        <div className="dm-head"><div><small>PROJECT</small><h4>Launch week</h4></div><div className="dm-progress"><span><Count from={3} to={4} cls="n-done-total" /> of 9 done</span><i><b /></i></div></div>
        <div className="dm-board">
          <div className="dm-col"><h5>To do <Count from={3} to={2} cls="n-todo" /></h5><Card cls="dm-a dm-src" title="Write release notes" tag="Docs" who="MR" /><Card title="Book the demo room" tag="Ops" who="SO" /><Card title="Prepare the FAQ" tag="Support" who="RL" /></div>
          <div className="dm-col"><h5>In progress <em className="dm-n n-doing"><i className="was">2</i><i className="mid">1</i><i className="now">2</i></em></h5>
            <div className="dm-slot dm-slot-a"><Card cls="dm-a" title="Write release notes" tag="Docs" who="MR" /></div>
            <Card cls="dm-b dm-src" title="Fix the sign-up email" tag="Engineering" who="SO" tone="steel" /><Card title="Record the product tour" tag="Marketing" who="MR" tone="peach" /></div>
          <div className="dm-col"><h5>Done <Count from={3} to={4} cls="n-done" /></h5>
            <div className="dm-slot dm-slot-b"><Card cls="dm-b dm-done" title="Fix the sign-up email" tag="Engineering" who="SO" tone="steel" /></div>
            <Card cls="dm-done" title="Pick the launch date" tag="Planning" who="MR" /><Card cls="dm-done" title="Invite beta teams" tag="Product" who="RL" /><Card cls="dm-done" title="Write the brief" tag="Docs" who="SO" /></div>
          <div className="dm-fly dm-fly-b"><Card title="Fix the sign-up email" tag="Engineering" who="SO" tone="steel" /></div>
          <div className="dm-fly dm-fly-a"><Card title="Write release notes" tag="Docs" who="MR" /></div>
          <Cursor who="s" name="Sam" /><Cursor who="m" name="Maya" />
        </div>
        <div className="dm-toast dm-toast-b"><span className="dm-av dm-av-s">S</span><p><b>Sam</b> moved <b>Fix the sign-up email</b> to Done</p></div>
        <div className="dm-toast dm-toast-a"><span className="dm-av dm-av-m">M</span><p><b>Maya</b> started <b>Write release notes</b></p></div>
      </div>
    </div></div>;
}
