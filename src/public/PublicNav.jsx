import { useState } from 'react';
import Icon from '../shell/Icon';
import AppBrand from '../shell/AppBrand';

const SECTIONS = [['platform', 'Product'], ['views', 'Features'], ['pricing', 'Developers']];

// Jump to a section of the landing page, from any public page.
export function goToSection(id) {
  if ((location.hash || '#/home').startsWith('#/home') || location.hash === '' || location.hash === '#/') {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  pendingSection = id;
  location.hash = '#/home';
}

// The landing page scrolls to the section a link on another page asked for.
let pendingSection = null;
export function takePendingSection() {
  const id = pendingSection;
  pendingSection = null;
  return id;
}

export function SectionLink({ to, className, children }) {
  return <a className={className} href="#/home" onClick={event => { event.preventDefault(); goToSection(to); }}>{children}</a>;
}

export default function PublicNav({ page }) {
  const [open, setOpen] = useState(false);
  const signed = Boolean(page.username);
  const links = <>{SECTIONS.map(([id, label]) => <SectionLink key={id} to={id}>{label}</SectionLink>)}<a href="#/status">Status</a></>;
  return <header className="public-nav"><div className="nav-inner"><AppBrand />
    <nav className="public-links" aria-label="Main navigation">{links}</nav>
    <div className="public-actions">
      {signed ? <><a className="nav-login" href="#/profile">{page.username}</a><a className="nav-cta" href="#/spaces">Open workspace <span>↗</span></a></>
        : <><a className="nav-login" href="/login">Log in</a><a className="nav-cta" href="/signup">Get started <span>↗</span></a></>}
      <button className="menu-button" type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(value => !value)}><Icon name="menu" size={20} /></button>
    </div></div>
    {open && <div className="mobile-public-links" onClick={() => setOpen(false)}>{links}{signed ? <a href="#/profile">My profile</a> : <a href="/login">Log in</a>}</div>}
  </header>;
}
