import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../shell/Icon';
import { initials } from '../../shell/shared';
import { act } from '../../app/store';
import { call } from '../api';
import { Picture } from '../manage/parts';
import { Loading, PageHead } from '../work/ui';

// Banner styles are a fixed list on the backend (User.coverStyle).
export const COVERS = [['dawn', 'Dawn'], ['dusk', 'Dusk'], ['lattice', 'Lattice'], ['dunes', 'Dunes'], ['steel', 'Steel'], ['ink', 'Ink']];
const coverOf = value => COVERS.some(([code]) => code === value) ? value : 'dawn';
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const Pen = () => <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false">
  <path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M13.5 6.5l4 4" stroke="currentColor" strokeWidth="2" /></svg>;

// Same rules as the backend, checked first so mistakes are explained here.
export function profileProblem(values, hadDisplayName) {
  if (!/^[a-zA-Z0-9_-]{3,30}$/.test(values.username.trim())) return 'Use 3–30 letters, numbers, underscores or hyphens for your username.';
  if (!values.displayName.trim() && hadDisplayName) return 'Display name cannot be empty. Enter the name teammates should see.';
  return '';
}

function LogoutButton({ work }) {
  return <button type="button" className="button small-button danger" aria-busy={work.logoutBusy} disabled={work.logoutBusy} onClick={() => act('logout')}>
    {work.logoutBusy ? 'Signing out…' : 'Log out'}</button>;
}

function CoverPicker({ user, busy }) {
  const now = user.coverUrl ? '' : coverOf(user.coverStyle);
  const upload = event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) { act('notice', 'Choose a PNG, JPG or WebP image.'); return; }
    if (file.size > 5 * 1024 * 1024) { act('notice', 'Choose an image no larger than 5 MB.'); return; }
    act('uploadCover', file);
  };
  return <div className="tf-cover-picker" role="group" aria-label="Choose a banner"><span>Banner</span>
    {COVERS.map(([code, label]) => <button key={code} type="button" className={`tf-cover-swatch tf-cover-${code}${code === now ? ' on' : ''}`} aria-pressed={code === now} title={label}
      disabled={busy} onClick={() => act('saveCover', code)}><span className="sr-only">{label}</span></button>)}
    <label className={`tf-cover-upload${busy ? ' is-busy' : ''}`} title="PNG, JPG or WebP, up to 5 MB">
      <input className="sr-only" type="file" accept={IMAGE_TYPES.join(',')} aria-label="Upload a banner image" disabled={busy} onChange={upload} />
      <Icon name="＋" size={13} />{busy ? 'Uploading…' : 'Upload'}</label>
  </div>;
}

function Details({ user, work }) {
  const [values, setValues] = useState({ username: user.username || '', displayName: user.displayName || '', bio: user.bio || '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = saving || work.avatarBusy || work.logoutBusy;
  const field = name => event => { setValues(current => ({ ...current, [name]: event.target.value })); setError(''); };
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const problem = profileProblem(values, Boolean(user.displayName));
    if (problem) { setError(problem); return; }
    const body = { username: values.username.trim(), bio: values.bio.trim() };
    if (values.displayName.trim()) body.displayName = values.displayName.trim();
    setSaving(true);
    try {
      const data = await call('/api/account', { method: 'PATCH', body });
      const refreshed = await act('profileSaved', data?.user, body);
      act('notice', refreshed ? 'Profile saved.' : 'Profile saved. The latest details could not be refreshed.');
    } catch (failure) { setError(failure.message || 'Your profile could not be saved. Try again.'); }
    finally { setSaving(false); }
  };
  const pick = event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) act('uploadAvatar', file);
  };
  return <section className="panel profile-form-panel"><div className="panel-title"><div><span className="eyebrow">EDIT PROFILE</span><h2>Your details</h2></div></div>
    <form className="profile-form" onSubmit={submit}>
      <div className="profile-fields">
        <label htmlFor="profile-username">Username<input id="profile-username" name="username" required minLength={3} maxLength={30} pattern={String.raw`[a-zA-Z0-9_\-]+`} autoComplete="username" value={values.username} disabled={busy} onChange={field('username')} /></label>
        <label htmlFor="profile-display-name">Display name<input id="profile-display-name" name="displayName" maxLength={100} autoComplete="name" placeholder="How teammates see you" value={values.displayName} disabled={busy} onChange={field('displayName')} /></label>
        <label className="profile-field-wide" htmlFor="profile-bio">Bio<textarea id="profile-bio" name="bio" rows={3} maxLength={1000} placeholder="A line about you" value={values.bio} disabled={busy} onChange={field('bio')} /></label>
      </div>
      <p className="profile-save-error" role="alert">{error}</p>
      <div className="profile-form-actions">
        <div className="profile-picture-actions">
          <input id="profile-avatar-file" className="profile-file-input sr-only" type="file" accept={IMAGE_TYPES.join(',')} disabled={busy} onChange={pick} />
          {user.avatarUrl && <button className="button ghost-button danger-ghost" type="button" disabled={busy} onClick={() => act('removeAvatar')}>Remove picture</button>}
        </div>
        <button className="button primary-button save-changes" type="submit" disabled={busy}>{saving ? 'Saving…' : 'Save changes'}</button>
      </div>
      <p className="profile-picture-hint">Use the pens on your banner and picture to personalise them. Pictures: PNG, JPG or WebP, up to 2 MB; banners up to 5 MB. Your email and permissions cannot be changed here.</p>
      <p className="profile-save-error" role="alert">{work.avatarError}</p>
    </form></section>;
}

export default function Profile({ work }) {
  const user = work.profile;
  const [pickerOpen, setPickerOpen] = useState(false);
  useEffect(() => { if (!work.coverBusy) setPickerOpen(false); }, [user?.coverStyle, user?.coverUrl, work.coverBusy]);
  const head = <PageHead kicker="MY ACCOUNT" title="Your profile" sub="The name and details your teammates see." />;
  const logoutAlert = <p className="profile-logout-error" role="alert">{work.logoutError}</p>;
  if (user === null) return <div className="account-profile">{head}<section className="panel profile-state"><Loading>Loading your profile…</Loading><LogoutButton work={work} />{logoutAlert}</section></div>;
  if (user.error) return <div className="account-profile">{head}<section className="panel profile-state"><div role="alert"><h2>Profile unavailable</h2><p>{user.error}</p></div>
    <div className="profile-actions"><button type="button" className="button small-button" onClick={() => act('reloadProfile')}>Try again</button><LogoutButton work={work} /></div>{logoutAlert}</section></div>;
  const name = user.displayName || user.username || 'Your account';
  const pictureBusy = work.avatarBusy || work.logoutBusy;
  return <div className="account-profile">{head}
    <section className="profile-hero profile-hero-new">
      <div className={`profile-cover tf-cover-${coverOf(user.coverStyle)}${user.coverUrl ? ' has-photo' : ''}`}>
        {user.coverUrl && <img className="tf-cover-photo" src={user.coverUrl} alt="" />}
        <button className="tf-pen tf-pen-cover" type="button" aria-expanded={pickerOpen} aria-label="Change banner" disabled={work.coverBusy} onClick={() => setPickerOpen(open => !open)}><Pen /></button>
        {pickerOpen && <CoverPicker user={user} busy={work.coverBusy} />}
      </div>
      <div className="profile-body">
        <div className="profile-avatar big"><span>{initials(name)}</span><Picture src={user.avatarUrl} />
          <label className="tf-pen tf-pen-avatar" htmlFor="profile-avatar-file" aria-disabled={pictureBusy} title="Change picture"><span className="sr-only">{work.avatarBusy ? 'Updating picture…' : 'Change picture'}</span><Pen /></label></div>
        <div className="profile-summary">
          <div className="profile-ident"><h2>{name}</h2><p>@{user.username || ''} · Personal account</p>{user.bio && <p className="profile-bio">{user.bio}</p>}</div>
          <div className="profile-actions"><Link className="button small-button" to="/dashboard">My dashboard ↗</Link><Link className="button small-button" to="/spaces">My spaces ↗</Link><LogoutButton work={work} /></div>
        </div>
        {logoutAlert}
        <dl className="profile-info"><div><dt>EMAIL</dt><dd>{user.email || 'Not set'}</dd></div></dl>
      </div>
    </section>
    <Details key={`${user.id}:${user.username}`} user={user} work={work} />
  </div>;
}
