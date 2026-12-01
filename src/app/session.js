import { call, cursorAll, listAll } from '../screens/api';
import { statusLabel, taskDeadline, taskDueDay } from '../screens/work/logic';
import { createChat } from './chat';

const WS_KEY = 'taskflow_real_ws';
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const COVERS = ['dawn', 'dusk', 'lattice', 'dunes', 'steel', 'ink'];

export function initialState(storage) {
  return {
    sidebarHidden: storage.get('taskflow_sidebar') === 'hidden',
    projectView: storage.get('taskflow_project_view') === 'list' ? 'list' : 'board',
    menuOpen: false, toast: { text: '', show: false },
    account: null, accountLoading: false, accountError: '',
    spaces: null, spacesLoading: false, spacesError: null,
    activeWs: null, workspace: null, activeProject: null, projectData: null, allTasks: null, allTasksError: null,
    profile: null, logoutBusy: false, logoutError: '', avatarBusy: false, avatarError: '', coverBusy: false,
    notes: null, notesError: '', unread: 0,
    adminAccess: null, adminAccessLoading: false, adminAccessCheckedAt: 0,
    chat: null,
  };
}

// The signed-in app: who is signed in, their workspaces, tasks, profile,
// notifications and admin access, and every action screens can ask for.
// Each loader carries a revision, so a late answer for an old account,
// workspace or project can never replace newer data.
//   store:   { get, set }            the app state
//   env:     { storage, session, cookies, go, leave, now, hidden, connect }
export function createApp(store, env) {
  const { get, set } = store;
  const rev = { account: 0, spaces: 0, workspace: 0, project: 0, tasks: 0, profile: 0, notes: 0, unread: 0 };
  let toastTimer = null, presenceBusy = false, avatarStamp = env.now();
  const userId = () => get().account?.id ?? null;
  const signedIn = () => userId() !== null;

  const chat = createChat({
    userId, listAll, call, connect: env.connect,
    onChange: snapshot => set({ chat: snapshot }),
    onNotifications: () => { void refreshNotifications(); },
    onSessionEnded: () => { void loadAccount(); },
    onAnalyticsChanged: workspaceId => env.emit('taskflow:analytics-changed', { workspaceId: String(workspaceId || '') }),
  });

  function notice(text) {
    set({ toast: { text: String(text || ''), show: true } });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set(state => ({ toast: { ...state.toast, show: false } })), 4200);
  }

  // ---- session ----
  async function loadAccount() {
    if (get().accountLoading) return;
    const request = ++rev.account;
    if (!env.cookies.hasMarker()) { set({ account: null, accountError: '' }); return; }
    set({ accountLoading: true, accountError: '' });
    let account = null, accountError = '';
    try {
      const data = await call('/api/me');
      if (request !== rev.account) return;
      if (!data?.user?.id) throw new Error('The server did not return your session. Please try again.');
      account = data.user;
    } catch (error) {
      if (request !== rev.account) return;
      if (error.status === 401 || error.status === 403) {
        env.cookies.clearMarker();
        env.session.notice('Your session has ended. Please sign in again.');
      } else {
        // An outage is not proof of expiry: keep the marker and offer a retry.
        accountError = error.message || 'Your session could not be checked. Try again.';
        account = get().account;
        if (account) notice(accountError);
      }
    }
    set({ account, accountError, accountLoading: false });
    if (!account || accountError) return;
    void presenceTick();
    void loadSpaces();
    void refreshNotifications();
    chat.start().catch(() => {});
    void loadProfile();
    void loadAdminAccess();
  }

  async function logout() {
    if (get().logoutBusy) return;
    set({ logoutBusy: true, logoutError: '' });
    let message = 'You’ve signed out. See you soon.';
    try {
      // Leave only after the server revoked the cookie session.
      await call('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      if (error.status === 401) message = 'Your session has already ended. Please sign in again.';
      else {
        const logoutError = `Could not sign out. Your session may still be active. ${error.status ? error.message : 'Check your connection and try again.'}`;
        set({ logoutBusy: false, logoutError });
        notice(logoutError);
        return;
      }
    }
    // Late answers from the old session must not restore cleared data.
    for (const key of Object.keys(rev)) rev[key]++;
    chat.stop();
    env.storage.remove(WS_KEY);
    env.cookies.clearMarker();
    env.session.notice(message);
    const { sidebarHidden, projectView } = get();
    set({ ...initialState(env.storage), sidebarHidden, projectView, chat: chat.snapshot(), adminAccess: false, adminAccessCheckedAt: env.now(), logoutBusy: true });
    env.leave('/login');
  }

  async function presenceTick() {
    if (!signedIn() || env.hidden() || presenceBusy) return;
    presenceBusy = true;
    try { await call('/api/presence', { method: 'POST' }); } catch { /* session errors surface elsewhere */ }
    finally { presenceBusy = false; }
  }

  // ---- workspaces ----
  const clearWorkspace = () => ({ activeWs: null, workspace: null, activeProject: null, projectData: null, allTasks: null, allTasksError: null });

  async function loadSpaces() {
    const request = ++rev.spaces, user = userId();
    const current = () => request === rev.spaces && user !== null && userId() === user;
    set({ spacesLoading: true, spacesError: null });
    try {
      const spaces = await listAll('/api/workspaces', 'workspaces', current);
      if (!current()) return;
      const saved = env.storage.get(WS_KEY);
      if (saved && !spaces.some(space => String(space.id) === saved)) {
        env.storage.remove(WS_KEY);
        if (String(get().activeWs || '') === saved) { rev.workspace++; rev.project++; rev.tasks++; set(clearWorkspace()); }
      }
      set({ spaces, spacesError: null, spacesLoading: false });
    } catch (error) {
      if (!current()) return;
      set({ spaces: null, spacesError: error.message, spacesLoading: false });
    }
    const saved = env.storage.get(WS_KEY);
    if (saved && !get().activeWs && (get().spaces || []).some(space => String(space.id) === saved)) await loadWorkspace(saved);
  }

  async function loadWorkspace(id) {
    const workspaceId = String(id), request = ++rev.workspace, user = userId();
    const current = () => request === rev.workspace && get().activeWs === workspaceId && signedIn();
    chat.setWorkspace(workspaceId, null, user);
    env.storage.set(WS_KEY, workspaceId);
    // Drop cached data and in-flight work before showing the new selection.
    rev.project++; rev.tasks++;
    set({ ...clearWorkspace(), activeWs: workspaceId });
    const base = `/api/workspaces/${encodeURIComponent(workspaceId)}`;
    let workspace;
    try {
      const [data, access] = await Promise.all([call(base), call(`${base}/access`)]);
      if (!current()) return;
      const perms = Array.isArray(access?.permissions) ? access.permissions : [];
      const [projects, members] = await Promise.all([
        perms.includes('projects.read') ? listAll(`${base}/projects`, 'projects', current) : [],
        perms.includes('members.read')
          ? listAll(`${base}/members`, 'members', current).then(rows => ({ rows })).catch(error => { if (error.status === 403) return { rows: [], denied: true }; throw error; })
          : { rows: [], denied: true },
      ]);
      if (!current()) return;
      workspace = { ws: data?.workspace || null, memberId: access?.memberId, roleId: access?.role?.id, roleName: access?.role?.name, perms, projects, members: members.rows, membersDenied: Boolean(members.denied) };
    } catch (error) {
      if (!current()) return;
      workspace = { error: error.message };
      env.storage.remove(WS_KEY);
    }
    set({ workspace });
    chat.setWorkspace(workspaceId, workspace, user);
    if (!workspace.error) await loadAllTasks();
  }

  function openWorkspace(id) {
    set({ menuOpen: false });
    env.go('/team');
    return loadWorkspace(id).catch(error => notice(error.message));
  }

  // ---- tasks ----
  async function loadProject(id) {
    if (!id) return;
    const projectId = String(id), workspaceId = get().activeWs, workspaceRevision = rev.workspace, request = ++rev.project;
    const current = () => request === rev.project && get().activeProject === projectId && get().activeWs === workspaceId && rev.workspace === workspaceRevision && signedIn();
    set({ activeProject: projectId, projectData: null });
    const perms = get().workspace?.perms || [];
    if (!perms.includes('projects.read') || !perms.includes('tasks.read')) {
      set({ projectData: { error: 'Your role cannot view tasks in this project.' } });
      return;
    }
    let projectData;
    try {
      const tasks = await listAll(`/api/projects/${encodeURIComponent(projectId)}/tasks`, 'tasks', current);
      if (!current()) return;
      projectData = { tasks };
    } catch (error) {
      if (!current()) return;
      projectData = { error: error.message };
    }
    set({ projectData });
    if (!projectData.error) await loadAllTasks();
  }

  // Every task in the workspace, grouped by project. quiet keeps the current
  // list on screen while it refreshes (after a save the task is already right).
  async function loadAllTasks({ quiet = false } = {}) {
    const { activeWs: workspaceId, workspace } = get(), workspaceRevision = rev.workspace, request = ++rev.tasks;
    const current = () => request === rev.tasks && get().activeWs === workspaceId && rev.workspace === workspaceRevision && get().workspace === workspace && signedIn();
    if (!workspaceId || !workspace || workspace.error) { set({ allTasks: null, allTasksError: null }); return; }
    if (!workspace.perms?.includes('projects.read') || !workspace.perms.includes('tasks.read')) {
      set({ allTasks: [], allTasksError: null });
      return;
    }
    const projects = workspace.projects || [];
    if (!quiet) set({ allTasks: null, allTasksError: null });
    try {
      const lists = await Promise.all(projects.map(project => listAll(`/api/projects/${encodeURIComponent(project.id)}/tasks`, 'tasks', current)));
      if (!current()) return;
      const allTasks = projects.map((project, index) => ({ project, tasks: lists[index] }));
      const patch = { allTasks, allTasksError: null };
      // The open project shows the same tasks as every other page.
      const open = allTasks.find(group => String(group.project.id) === String(get().activeProject));
      if (quiet && open && get().projectData && !get().projectData.error) patch.projectData = { tasks: open.tasks };
      set(patch);
    } catch (error) {
      if (!current() || quiet) return;
      set({ allTasks: null, allTasksError: error.message });
    }
  }

  // Apply a changed task to every list that holds it.
  function applyTask(id, change) {
    const key = String(id), edit = task => String(task.id) === key ? { ...task, ...change } : task;
    set(state => ({
      allTasks: state.allTasks && state.allTasks.map(group => ({ ...group, tasks: (group.tasks || []).map(edit) })),
      projectData: state.projectData?.tasks ? { ...state.projectData, tasks: state.projectData.tasks.map(edit) } : state.projectData,
    }));
  }

  function findTask(id) {
    const key = String(id), { allTasks, projectData, workspace } = get();
    for (const group of allTasks || []) {
      const task = (group.tasks || []).find(item => String(item.id) === key);
      if (task) return { task, project: group.project || {} };
    }
    const task = projectData?.tasks?.find(item => String(item.id) === key);
    return task ? { task, project: (workspace?.projects || []).find(project => String(project.id) === String(task.projectId)) || {} } : null;
  }

  async function patchTask(id, version, changes, message) {
    try {
      const data = await call(`/api/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: { version, ...changes } });
      if (data?.task) applyTask(id, data.task);
      notice(message || 'Task saved.');
      void loadAllTasks({ quiet: true });
      return true;
    } catch (error) {
      notice(error.status === 409 ? 'Someone changed this task first. The latest version is loaded.' : error.message);
      if (get().activeProject) await loadProject(get().activeProject); else await loadAllTasks();
      return false;
    }
  }

  // Returns 'title' when that field needs the person's attention.
  async function saveTask(id, values) {
    const hit = findTask(id);
    if (!hit) { notice('This task is no longer available.'); return undefined; }
    const task = hit.task, title = String(values.title || '').trim(), description = String(values.description || '');
    if (!title) { notice('Give the task a title.'); return 'title'; }
    if (title.length > 200) { notice('Keep the title under 200 characters.'); return 'title'; }
    if (description.length > 10000) { notice('Keep the description under 10,000 characters.'); return undefined; }
    const changes = {};
    if (title !== task.title) changes.title = title;
    if (description !== (task.description || '')) changes.description = description;
    for (const name of ['status', 'priority']) if (values[name] && values[name] !== String(task[name] || '')) changes[name] = values[name];
    const assignee = values.assigneeId || null;
    if (String(assignee || '') !== String(task.assigneeId || '')) changes.assigneeId = assignee;
    if ((values.due || '') !== taskDueDay(task)) {
      if (!values.due) changes.dueAt = null;
      else {
        const dueAt = taskDeadline(values.due, new Date(env.now()));
        if (!dueAt) { notice('Choose today or a future due date.'); return undefined; }
        changes.dueAt = dueAt;
      }
    }
    if (!Object.keys(changes).length) { notice('Nothing to save yet.'); return undefined; }
    await patchTask(task.id, Number(task.version) || 1, changes, 'Task saved.');
    return undefined;
  }

  async function deleteTask(id) {
    const hit = findTask(id);
    if (!hit) return;
    const { task, project } = hit, key = String(task.id), keep = item => String(item.id) !== key, workspaceId = get().activeWs;
    try {
      await call(`/api/tasks/${encodeURIComponent(task.id)}`, { method: 'DELETE' });
      if (get().activeWs !== workspaceId) { notice('Task deleted.'); return; }
      set(state => ({
        allTasks: state.allTasks && state.allTasks.map(group => ({ ...group, tasks: (group.tasks || []).filter(keep) })),
        projectData: state.projectData?.tasks ? { ...state.projectData, tasks: state.projectData.tasks.filter(keep) } : state.projectData,
      }));
      notice('Task deleted.');
      env.go(project?.id ? `/project/${project.id}` : '/tasks');
      void loadAllTasks();
    } catch (error) { notice(error.message); }
  }

  // Every way of adding a task ends here. It is assigned to its creator, so it
  // shows in My tasks. Returns true, or false after a toast; with
  // { inline: true } it returns the error text for the form to show instead.
  async function addTask(projectId, rawTitle, due, options = {}) {
    const title = String(rawTitle || '').trim(), workspaceId = get().activeWs, workspace = get().workspace;
    const dueAt = taskDeadline(due, new Date(env.now()));
    const fail = message => { if (options.inline) return message; notice(message); return false; };
    if (!title) return fail('Give the task a title.');
    if (title.length > 200) return fail('Keep the title under 200 characters.');
    if (!projectId || !(workspace?.projects || []).some(project => String(project.id) === String(projectId))) return fail('Choose a project.');
    if (!dueAt) return fail('Choose today or a future due date.');
    const body = { title, dueAt };
    if (['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(options.priority)) body.priority = options.priority;
    if (workspace.memberId) body.assigneeId = workspace.memberId;
    try {
      await call(`/api/projects/${encodeURIComponent(projectId)}/tasks`, { method: 'POST', body });
      if (get().activeWs !== workspaceId) return false;
      await loadAllTasks({ quiet: true });
      notice('Task added.');
      return true;
    } catch (error) { return fail(error.message); }
  }

  async function createProject(rawName) {
    const name = String(rawName || '').trim(), workspaceId = get().activeWs;
    if (!name || !workspaceId) { notice('Give the project a name.'); return; }
    try {
      const data = await call(`/api/workspaces/${encodeURIComponent(workspaceId)}/projects`, { method: 'POST', body: { name } });
      if (!data?.project?.id) return;
      // The person may have switched workspace while this was saving: never pull them back.
      if (get().activeWs !== workspaceId) { notice(`Project “${name}” created in the workspace you left.`); return; }
      notice('Project created.');
      await loadWorkspace(workspaceId);
      env.go(`/project/${data.project.id}`);
    } catch (error) { notice(error.message); }
  }

  async function deleteProject(id, typed) {
    const project = (get().workspace?.projects || []).find(item => String(item.id) === String(id));
    if (!project) return;
    if (typed !== project.name) { notice('Type the exact project name to confirm.'); return; }
    const workspaceId = get().activeWs;
    try {
      await call(`/api/projects/${encodeURIComponent(project.id)}`, { method: 'DELETE', body: { confirmation: typed } });
      if (get().activeWs !== workspaceId) { notice('Project deleted.'); return; }
      set(state => ({ projectData: null, activeProject: null, workspace: { ...state.workspace, projects: state.workspace.projects.filter(item => String(item.id) !== String(project.id)) } }));
      notice('Project deleted.');
      env.go('/projects');
      await loadWorkspace(get().activeWs);
    } catch (error) { notice(error.message); }
  }

  // ---- notifications ----
  async function loadUnread() {
    if (!signedIn()) { set({ unread: 0 }); return; }
    const request = ++rev.unread, user = userId();
    try {
      const data = await call('/api/notifications/unread-count');
      if (request === rev.unread && userId() === user) set({ unread: typeof data?.count === 'number' ? data.count : 0 });
    } catch { /* the bell keeps its last count */ }
  }

  async function loadNotes() {
    if (!signedIn()) return;
    const request = ++rev.notes, user = userId();
    const current = () => request === rev.notes && userId() === user;
    try {
      const notes = await cursorAll('/api/notifications', 'notifications', current);
      if (current()) set({ notes, notesError: '' });
    } catch (error) { if (current()) set({ notesError: error.message }); }
  }

  async function refreshNotifications() { await loadUnread(); await loadNotes(); }

  async function markRead(path) {
    try { await call(path, { method: 'POST', body: {} }); await refreshNotifications(); } catch (error) { notice(error.message); }
  }

  // ---- profile ----
  // The API always returns an avatar URL; with no picture it serves a grey
  // silhouette. Asking for the bytes lets the app show initials instead, and
  // a version stamp keeps a replaced picture out of the browser cache.
  async function avatarHasPicture(url) {
    try {
      const response = await fetch(url, { cache: 'no-store', credentials: 'same-origin' });
      const type = (response.headers.get('content-type') || '').toLowerCase();
      return response.ok && type.startsWith('image/') && !type.includes('svg');
    } catch { return true; }
  }

  async function loadProfile(quiet = false) {
    const request = ++rev.profile, user = userId();
    const current = () => request === rev.profile && user !== null && userId() === user;
    try {
      const data = await call('/api/account');
      if (!current()) return false;
      if (!data?.user) throw new Error('The server did not return your profile. Please try again.');
      const profile = { ...data.user };
      if (profile.avatarUrl) {
        const live = await avatarHasPicture(profile.avatarUrl);
        if (!current()) return false;
        profile.avatarUrl = live ? (profile.avatarUrl.startsWith('data:') ? profile.avatarUrl : `${profile.avatarUrl}${profile.avatarUrl.includes('?') ? '&' : '?'}v=${avatarStamp}`) : null;
      }
      set({ profile });
      return true;
    } catch (error) {
      if (!current()) return false;
      if (!quiet || !get().profile) set({ profile: { error: error.message } });
      return false;
    }
  }

  // Profile.jsx saved the form; keep the header name and profile in step.
  function profileSaved(user, body) {
    set(state => ({ profile: { ...state.profile, ...(user || {}), ...body }, account: { ...state.account, username: body.username } }));
    return loadProfile(true);
  }

  const sameUser = user => signedIn() && userId() === user;

  async function uploadImage(path, file, maxMb) {
    if (!IMAGE_TYPES.includes(file.type)) throw new Error('Choose a PNG, JPG or WebP image.');
    if (file.size > maxMb * 1024 * 1024) throw new Error(`Choose an image no larger than ${maxMb} MB.`);
    const response = await fetch(path, { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': file.type }, body: file });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error?.message || 'Your picture could not be uploaded. Try again.');
    return data;
  }

  async function uploadAvatar(file) {
    const state = get();
    if (!file || state.avatarBusy || state.logoutBusy) return;
    const user = userId();
    set({ avatarBusy: true, avatarError: '' });
    try {
      await uploadImage('/api/account/avatar', file, 2);
      if (!sameUser(user)) return;
      avatarStamp = env.now();
      const refreshed = await loadProfile(true);
      if (sameUser(user)) notice(refreshed ? 'Picture updated.' : 'Picture uploaded. The latest profile could not be refreshed.');
    } catch (error) { if (sameUser(user)) set({ avatarError: error.message || 'Check your connection and try again.' }); }
    finally { set({ avatarBusy: false }); }
  }

  async function removeAvatar() {
    const state = get();
    if (state.avatarBusy || state.logoutBusy) return;
    const user = userId();
    set({ avatarBusy: true, avatarError: '' });
    try {
      await call('/api/account/avatar', { method: 'DELETE' });
      if (!sameUser(user)) return;
      avatarStamp = env.now();
      set(current => ({ profile: current.profile && { ...current.profile, avatarUrl: null } }));
      const refreshed = await loadProfile(true);
      if (sameUser(user)) notice(refreshed ? 'Picture removed.' : 'Picture removed. The latest profile could not be refreshed.');
    } catch (error) { if (sameUser(user)) set({ avatarError: error.message || 'The picture could not be removed. Try again.' }); }
    finally { set({ avatarBusy: false }); }
  }

  // The banner is one of the fixed styles, or an uploaded image.
  async function saveCover(style) {
    const { coverBusy, profile } = get();
    if (coverBusy || !profile || profile.error || !COVERS.includes(style)) return;
    if (profile.coverStyle === style && !profile.coverUrl) return;
    const before = { coverStyle: profile.coverStyle, coverUrl: profile.coverUrl };
    set({ coverBusy: true, profile: { ...profile, coverStyle: style, coverUrl: null } });
    try {
      const data = await call('/api/account', { method: 'PATCH', body: { coverStyle: style } });
      if (data?.user) set(state => ({ profile: state.profile && { ...state.profile, coverStyle: data.user.coverStyle, coverUrl: data.user.coverUrl } }));
      notice('Banner updated.');
    } catch (error) {
      set(state => ({ profile: state.profile && { ...state.profile, ...before } }));
      notice(error.message || 'The banner could not be saved.');
    } finally { set({ coverBusy: false }); }
  }

  async function uploadCover(file) {
    const { coverBusy, profile } = get();
    if (!file || coverBusy || !profile || profile.error) return;
    const user = userId();
    set({ coverBusy: true });
    try {
      const data = await uploadImage('/api/account/cover', file, 5);
      if (!sameUser(user)) return;
      set(state => ({ profile: state.profile && { ...state.profile, coverUrl: data.coverUrl } }));
      notice('Banner updated.');
    } catch (error) { notice(error.message || 'Check your connection and try again.'); }
    finally { set({ coverBusy: false }); }
  }

  // ---- platform admin ----
  // /api/me says whether the account is an administrator, so ordinary
  // accounts never probe /api/admin/me (and never log an expected 403).
  async function loadAdminAccess() {
    const state = get();
    if (!signedIn() || state.adminAccessLoading) return;
    if (state.account.isPlatformAdmin === false) { set({ adminAccess: false, adminAccessCheckedAt: env.now() }); return; }
    const user = userId();
    set({ adminAccessLoading: true });
    let adminAccess = false;
    try { await call('/api/admin/me'); adminAccess = true; }
    catch (error) {
      // 401, 403 and 404 mean there is no console for this visitor; anything
      // else is an outage, and the person is told so on the way home.
      if (![401, 403, 404].includes(error.status)) notice(error.message || 'The admin console is unavailable right now.');
    }
    if (userId() === user) set({ adminAccess, adminAccessLoading: false, adminAccessCheckedAt: env.now() });
  }

  // ---- frame ----
  function toggleSidebar() {
    const sidebarHidden = !get().sidebarHidden;
    env.storage.set('taskflow_sidebar', sidebarHidden ? 'hidden' : 'shown');
    set({ sidebarHidden });
    env.focus('.sidebar-toggle');
  }

  function toggleMenu() {
    const menuOpen = !get().menuOpen;
    set({ menuOpen });
    env.focus(menuOpen ? '.sidebar-close' : '.app-menu');
  }

  function setProjectView(view) {
    const projectView = view === 'list' ? 'list' : 'board';
    env.storage.set('taskflow_project_view', projectView);
    set({ projectView });
  }

  const guarded = task => Promise.resolve().then(task).catch(error => notice(error.message));

  const actions = {
    notice, sidebar: toggleSidebar, menu: toggleMenu,
    routeChanged: () => { if (get().menuOpen) set({ menuOpen: false }); },
    retrySession: () => guarded(loadAccount),
    checkAdmin: () => guarded(loadAdminAccess),
    retrySpaces: () => guarded(loadSpaces),
    retryWorkspace: () => guarded(() => get().activeWs && loadWorkspace(get().activeWs)),
    openWorkspace,
    reloadTasks: () => guarded(loadAllTasks),
    openProject: id => guarded(() => loadProject(id)),
    setProjectView, saveTask, deleteTask, addTask, createProject, deleteProject,
    setTaskStatus: (id, version, status) => patchTask(id, version, { status }, `Status set to ${statusLabel(status)}.`),
    moveTask(id, version, status) {
      // Move the card at once; the server's answer confirms or reverts it.
      set(state => ({ projectData: state.projectData?.tasks ? { ...state.projectData, tasks: state.projectData.tasks.map(task => String(task.id) === String(id) ? { ...task, status } : task) } : state.projectData }));
      return patchTask(id, version, { status }, `Moved to ${statusLabel(status)}.`);
    },
    // Screens that save on their own ask the app to refresh what it shares.
    reloadWorkspace: () => (get().activeWs ? loadWorkspace(get().activeWs) : Promise.resolve()),
    async openNewWorkspace(id) { await loadSpaces(); if (id) { env.go('/team'); await loadWorkspace(id); } },
    async workspaceSaved() { void loadSpaces(); await loadWorkspace(get().activeWs); },
    async workspaceDeleted(name) {
      env.storage.remove(WS_KEY);
      rev.workspace++; rev.project++; rev.tasks++;
      chat.setWorkspace(null, null, userId());
      set({ ...clearWorkspace(), spaces: null });
      env.go('/spaces');
      notice(`Workspace “${name}” was deleted.`);
      await loadSpaces();
    },
    profileSaved,
    reloadProfile: () => { set({ profile: null }); return loadProfile(); },
    uploadAvatar, removeAvatar, saveCover, uploadCover, logout,
    reloadNotes: () => guarded(loadNotes),
    markNoteRead: id => markRead(`/api/notifications/${encodeURIComponent(id)}/read`),
    markAllNotesRead: () => markRead('/api/notifications/read-all'),
    watchAnalytics: id => chat.watchAnalytics(id),
    chatEnter: () => chat.enter(),
    chatOpen: id => chat.openConversation(id),
    chatSend: text => chat.send(text),
    chatCreate: (name, memberIds) => chat.createConversation(name, memberIds),
    chatClearCreateError: () => chat.clearCreateError(),
    chatReload: () => chat.loadConversations(),
    chatOlder: () => chat.history({ older: true }),
    chatReconnect: () => chat.reconnect(),
    chatBack: () => chat.back(),
  };

  set({ ...initialState(env.storage), chat: chat.snapshot() });
  return { actions, start: loadAccount, presenceTick, signedIn };
}
