import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from './Icon';
import { act } from '../app/store';
import { initials } from './shared';

// The header picture: hovering (or clicking, on touch screens) opens a small
// card with who is signed in, quick links and Log out.
export default function AccountMenu({ frame }) {
  const { username, displayName, email, avatarUrl, coverStyle, logoutBusy, workspace } = frame;
  const [open, setOpen] = useState(false);
  const box = useRef(null), timer = useRef(0), pointer = useRef('');
  const { pathname } = useLocation();
  const name = displayName || username || 'Account';
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = event => { if (!box.current?.contains(event.target)) setOpen(false); };
    const key = event => { if (event.key === 'Escape') { setOpen(false); box.current?.querySelector('.header-avatar')?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key); };
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = () => { clearTimeout(timer.current); setOpen(true); };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 180); };
  const picture = avatarUrl ? <img src={avatarUrl} alt="" /> : initials(name);
  return <div className={`account-menu${open ? ' is-open' : ''}`} ref={box} onMouseEnter={show} onMouseLeave={hide}>
    <button className="header-avatar" type="button" aria-label="Your account" aria-haspopup="true" aria-expanded={open} aria-controls="account-card"
      onPointerDown={event => { pointer.current = event.pointerType; }}
      onClick={() => { const mouse = pointer.current === 'mouse'; pointer.current = ''; setOpen(value => mouse || !value); }}>{picture}</button>
    {open && <div className="account-card" id="account-card" role="group" aria-label="Your account">
      <div className={`profile-cover account-card-cover tf-cover-${coverStyle || "dawn"}`} aria-hidden="true" />
      <div className="account-card-who">
        <span className="account-card-av">{picture}</span>
        <b>{name}</b><small>@{username}</small>
        {email && <small className="account-card-mail">{email}</small>}
        {workspace?.roleName && <span className="account-card-role"><Icon name="⚑" size={11} />{workspace.roleName} in {workspace.name}</span>}
      </div>
      <nav className="account-card-links" aria-label="Account">
        <Link to="/profile"><Icon name="☻" size={15} />My profile</Link>
        <Link to="/account"><Icon name="⚙" size={15} />Account settings</Link>
        <Link to="/friends"><Icon name="◈" size={15} />Friends</Link>
      </nav>
      <button className="account-card-logout" type="button" disabled={logoutBusy} aria-busy={logoutBusy} onClick={() => act('logout')}>
        <Icon name="↗" size={15} />{logoutBusy ? 'Signing out…' : 'Log out'}</button>
    </div>}
  </div>;
}
