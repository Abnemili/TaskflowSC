import { Component, useEffect, useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { documentTitle, isPublic, pageId, parseRoute, titleOf } from '../app/routes';
import { act, getState, useAppState } from '../app/store';
import { publicPages } from '../public';
import { screens } from '../screens';
import Header from './Header';
import DemoBar from '../demo/DemoBar';
import Sidebar from './Sidebar';

const hasSessionMarker = () => /(?:^|;\s*)taskflow_known=1/.test(document.cookie);
const ADMIN_RECHECK_MS = 30000;

// One broken screen must not take the sidebar and navigation down with it.
class ScreenBoundary extends Component {
  state = { failed: null };
  static getDerivedStateFromError(error) { return { failed: error }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="state-page" role="alert"><h1>This screen could not load.</h1><p>{this.state.failed.message || 'An unexpected error occurred.'}</p><Link className="button dark-button" to="/spaces">Your spaces ↗</Link></div>;
  }
}

function PublicPage({ page }) {
  const Page = publicPages[page.id];
  return Page ? <ScreenBoundary key={page.id}><Page page={page} /></ScreenBoundary> : null;
}

// Page-wide effects: title, closing the mobile menu and starting each
// new route at the top.
function useDocument(state, route, path) {
  useEffect(() => { document.title = documentTitle(route, state.adminAccess); });
  const last = useRef(path);
  useLayoutEffect(() => {
    if (last.current === path) return;
    last.current = path;
    act('routeChanged');
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('.app-content')?.scrollTo({ top: 0, behavior: 'instant' });
  }, [path]);
  // The open mobile menu keeps keyboard focus inside the sidebar.
  useEffect(() => {
    if (!state.menuOpen) return undefined;
    const keys = event => {
      if (event.key === 'Escape') { event.preventDefault(); act('menu'); return; }
      if (event.key !== 'Tab') return;
      const controls = [...document.querySelectorAll('.sidebar a[href], .sidebar button:not([disabled])')].filter(element => element.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', keys);
    return () => document.removeEventListener('keydown', keys);
  }, [state.menuOpen]);
}

// What the sidebar, header and screens read.
function appFrame(state, route, id) {
  const { account, profile, workspace: data, activeProject } = state;
  const project = (data?.projects || []).find(item => String(item.id) === String(activeProject));
  return {
    id, title: titleOf(id), entity: route.entity, username: account.username || '', avatarUrl: profile?.avatarUrl || '',
    displayName: profile?.displayName || '', email: profile?.email || account.email || '', coverStyle: profile?.coverStyle || '', logoutBusy: state.logoutBusy,
    unread: state.unread, collapsed: state.sidebarHidden, menuOpen: state.menuOpen,
    spaces: state.spaces, spacesLoading: state.spacesLoading, spacesError: Boolean(state.spacesError), activeWs: state.activeWs,
    projectName: project?.name || '', isAdmin: state.adminAccess === true,
    workspace: data ? { name: data.ws?.name || '', ready: Boolean(data.ws), error: Boolean(data.error), roleName: data.roleName || '', perms: data.perms || [] } : null,
    work: {
      username: account.username || '', accountId: account.id, spaces: state.spaces, spacesError: state.spacesError, activeWs: state.activeWs,
      workspace: data, allTasks: state.allTasks, allTasksError: state.allTasksError, activeProject, projectData: state.projectData,
      projectView: state.projectView, routeId: route.id, entity: route.entity, profile, logoutBusy: state.logoutBusy, logoutError: state.logoutError,
      avatarBusy: state.avatarBusy, avatarError: state.avatarError, coverBusy: state.coverBusy, notes: state.notes, notesError: state.notesError, chat: state.chat,
    },
  };
}

function SignedInApp({ frame }) {
  const Screen = screens[frame.id];
  return <div className={`app-shell${frame.collapsed ? ' is-collapsed' : ''}`}>
    <Sidebar frame={frame} />
    {frame.menuOpen && <button className="sidebar-backdrop" type="button" onClick={() => act('menu')} aria-label="Close navigation" tabIndex={-1} />}
    <div className="app-main">
      <Header frame={frame} />
      <main className="app-content" data-page={frame.id}>
        {Screen ? <ScreenBoundary key={frame.id}><Screen work={frame.work} /></ScreenBoundary> : <Missing />}
      </main>
    </div>
  </div>;
}

const Missing = () => <div className="state-page"><span className="eyebrow">NOT FOUND</span><h1>This page does not exist.</h1>
  <p>The link may be old. Head back to your spaces.</p><Link className="button dark-button" to="/spaces">Your spaces ↗</Link></div>;

// Decides what the current address shows: a public page, a gate while the
// session or admin access is checked, or the signed-in app.
function Page({ state, route }) {
  const id = pageId(route), signedIn = Boolean(state.account);
  const isPrivate = !isPublic(route) && !['login', 'signup'].includes(route.name);
  const page = extra => ({ username: state.account?.username || '', accountError: state.accountError, ...extra });
  const needsLogin = isPrivate && !signedIn && !hasSessionMarker();
  const adminGate = isPrivate && signedIn && id === '34' && state.adminAccess !== true;
  const adminStale = adminGate && state.adminAccess === false && Date.now() - state.adminAccessCheckedAt > ADMIN_RECHECK_MS;
  const wantProject = route.name === 'project' && signedIn && state.workspace?.ws && String(route.id) !== String(state.activeProject);

  useEffect(() => {
    if (['login', 'signup'].includes(route.name) || needsLogin) window.location.replace(`/${route.name === 'signup' ? 'signup' : 'login'}`);
  }, [route.name, needsLogin]);
  useEffect(() => {
    if (!adminGate || state.adminAccessLoading) return;
    if (state.adminAccess === null || adminStale) act('checkAdmin');
    else window.location.hash = '#/home';
  }, [adminGate, adminStale, state.adminAccess, state.adminAccessLoading]);
  useLayoutEffect(() => {
    if (wantProject && String(getState().activeProject) !== String(route.id)) act('openProject', route.id);
  }, [wantProject, route.id]);

  if (isPublic(route)) return <PublicPage page={page({ id: route.name === 'home' ? 'home' : route.id })} />;
  if (['login', 'signup'].includes(route.name) || needsLogin) return null;
  if (!signedIn) return <PublicPage page={page({ id: 'session', profileRoute: id === '22' })} />;
  if (adminGate) return <PublicPage page={page({ id: 'admin-check' })} />;
  return <SignedInApp frame={appFrame(state, route, id)} />;
}

function Toast({ toast }) {
  return <div id="toast" role="status" aria-live="polite" className={toast.show ? 'show' : undefined}>{toast.text}</div>;
}

export default function AppFrame() {
  const state = useAppState();
  const { pathname } = useLocation();
  const route = parseRoute(pathname);
  useDocument(state, route, pathname);
  return <>
    <div id="app"><Page state={state} route={route} /></div>
    <Toast toast={state.toast} />
    <DemoBar />
  </>;
}
