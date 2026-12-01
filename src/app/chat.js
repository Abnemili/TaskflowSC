// The live connection: team chat, plus the notification and analytics events
// that share the same Socket.IO socket. Conversation records come from HTTP;
// messages use the acknowledged Socket.IO protocol. No React and no DOM: the
// app store copies snapshot() after every change, and drafts live in the screen.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_CONNECTED = [404, 405, 501];

export function chatErrorText(error) {
  const code = error && (error.code || error.data?.code);
  return ({
    UNAUTHENTICATED: 'Your session has ended. Sign in again to continue.',
    FORBIDDEN: 'You no longer have access to this conversation.',
    RATE_LIMITED: 'Please wait a moment before trying again.',
    BUSY: 'The connection is processing another request. Try again.',
    TIMEOUT: 'The server did not confirm the request. You can retry safely.',
    UNAVAILABLE: 'The chat connection is unavailable. Please retry.',
  })[code] || error?.message || 'Chat could not complete the request. Please retry.';
}

export function mergeMessages(existing, incoming) {
  const byId = new Map(existing.map(message => [message.id, message]));
  for (const message of incoming) {
    if (!message || typeof message.id !== 'string' || typeof message.body !== 'string') throw new Error('The service returned an unreadable message. Please retry.');
    byId.set(message.id, message);
  }
  return [...byId.values()].sort((a, b) => (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) || a.id.localeCompare(b.id));
}

// Loads the Socket.IO client the server ships, once.
export function loadSocketIo() {
  if (window.io) return Promise.resolve(window.io);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/socket.io/socket.io.js';
    const fail = () => { clearTimeout(timer); script.remove(); reject(new Error('The chat connection could not load. Please retry.')); };
    const timer = setTimeout(fail, 12000);
    script.onload = () => { clearTimeout(timer); resolve(window.io); };
    script.onerror = fail;
    document.head.append(script);
  });
}

export function createChat({ userId, listAll, call, onChange, onNotifications, onSessionEnded, onAnalyticsChanged, connect }) {
  let workspaceId = null, access = null, owner = null, revision = 0;
  let conversations = null, listError = null, listBusy = false, selectedId = null;
  let messages = [], cursor = null, historyError = '', historyBusy = false, historyLoaded = false;
  let createBusy = false, createError = '';
  let sendBusy = false, sendError = '', joinedId = null, threadRevision = 0;
  let socket = null, socketLoading = null, connection = 'idle', connectionError = '';
  let joining = null, socketEpoch = 0, historyPending = null, refreshQueued = false;
  let mobileThread = false, refreshTimer = null, requestQueue = Promise.resolve(), analyticsId = null;
  const pendingSends = new Map();
  const can = code => Boolean(access && (access.perms || []).includes(code));
  const current = (workspace, rev) => workspaceId === workspace && revision === rev && userId() !== null && userId() === owner;
  const changed = () => onChange(snapshot());

  function snapshot() {
    return { conversations, listError, listBusy, selectedId, messages, cursor, historyError, historyBusy, historyLoaded,
      sendBusy, sendError, connection, connectionError, createBusy, createError, mobileThread };
  }

  // The list shows each conversation's newest message, and the busiest first.
  function showLatest(id) {
    const last = messages.at(-1);
    const row = (conversations || []).find(item => item.id === id);
    // Same text can arrive twice ("OK", "OK"): compare the time too, not only the words.
    if (!last || !row || (row.lastMessage?.body === last.body && row.lastMessage?.createdAt === last.createdAt && conversations[0]?.id === id)) return;
    conversations = [{ ...row, lastMessage: { body: last.body, createdAt: last.createdAt } }, ...conversations.filter(item => item.id !== id)];
  }

  function clearThread() {
    threadRevision++; selectedId = null; messages = []; cursor = null; historyError = ''; historyBusy = false; historyLoaded = false;
    sendBusy = false; sendError = ''; joinedId = null; joining = null; historyPending = null; refreshQueued = false; mobileThread = false;
  }

  function request(event, payload) {
    const target = socket, epoch = socketEpoch;
    const work = () => new Promise((resolve, reject) => {
      if (!target?.connected || target !== socket || epoch !== socketEpoch) { reject(Object.assign(new Error('The chat connection is offline. Reconnect and retry.'), { code: 'UNAVAILABLE' })); return; }
      target.timeout(12000).emit(event, payload, (timeout, reply) => {
        if (timeout) { reject(Object.assign(new Error('The server did not confirm the request.'), { code: 'TIMEOUT' })); return; }
        if (!reply?.ok) { reject(Object.assign(new Error(chatErrorText(reply?.error)), { code: reply?.error?.code || 'UNAVAILABLE' })); return; }
        resolve(reply.data);
      });
    });
    // The server accepts one acknowledged operation per socket at a time.
    const pending = requestQueue.then(work, work);
    requestQueue = pending.catch(() => {});
    return pending;
  }
  const leave = (scope, id) => { if (id && socket?.connected) request('room:leave', { scope, id }).catch(() => {}); };

  // Called when the workspace changes (data null) and again once it has loaded.
  function setWorkspace(id, data, accountId) {
    const nextId = id ? String(id) : null;
    if (nextId === workspaceId && accountId === owner) {
      // A reload of the same workspace announces itself with no data first; keep chat
      // working (and any conversation being created) until the new data arrives.
      if (!data) return;
      const lostAccess = access?.ws && (!data?.ws || !(data.perms || []).includes('chat.read'));
      access = data;
      if (lostAccess) { const previous = joinedId; revision++; clearThread(); pendingSends.clear(); conversations = null; listError = null; listBusy = false; createBusy = false; createError = ''; leave('conversation', previous); }
      changed();
      return;
    }
    const oldId = joinedId;
    revision++; clearThread(); pendingSends.clear();
    workspaceId = nextId; access = data; owner = accountId;
    conversations = null; listError = null; listBusy = false; createBusy = false; createError = '';
    clearTimeout(refreshTimer); refreshTimer = null;
    leave('conversation', oldId);
    changed();
  }

  async function loadConversations() {
    if (!workspaceId || !access?.ws || !can('chat.read') || listBusy) return;
    const workspace = workspaceId, rev = revision;
    listBusy = true; listError = null; changed();
    try {
      const rows = await listAll(`/api/workspaces/${encodeURIComponent(workspace)}/conversations`, 'conversations', () => current(workspace, rev));
      if (!current(workspace, rev)) return;
      if (!rows.every(item => UUID.test(item.id) && (!item.workspaceId || item.workspaceId === workspace))) throw new Error('The service returned an unreadable conversation list. Please retry.');
      conversations = rows.filter(item => !item.archivedAt);
      if (selectedId && !conversations.some(item => item.id === selectedId)) { clearThread(); pendingSends.clear(); }
    } catch (error) {
      if (!current(workspace, rev)) return;
      if (error.status === 403) { clearThread(); pendingSends.clear(); conversations = []; }
      listError = { status: error.status || 0, message: NOT_CONNECTED.includes(error.status) ? 'Conversations are not connected yet. They will appear here when your workspace chat is available.' : chatErrorText(error) };
    } finally {
      if (current(workspace, rev)) { listBusy = false; changed(); }
    }
  }

  // The chat screen asks for the list when it opens.
  function enter() {
    if (access?.ws && can('chat.read') && conversations === null && !listBusy && !listError) void loadConversations();
  }

  async function joinConversation(id) {
    if (joinedId === id) return;
    if (joining?.id === id) return joining.promise;
    const epoch = socketEpoch;
    const promise = request('room:join', { scope: 'conversation', id }).then(() => {
      if (socketEpoch === epoch && selectedId === id) joinedId = id;
      else if (socketEpoch === epoch) leave('conversation', id);
    });
    joining = { id, promise };
    try { await promise; } finally { if (joining?.promise === promise) joining = null; }
  }

  async function history({ older = false } = {}) {
    if (!selectedId || !can('chat.read')) return;
    if (historyPending) { if (!older) refreshQueued = true; return historyPending; }
    const id = selectedId, workspace = workspaceId, rev = revision, thread = threadRevision;
    const before = older ? cursor : null;
    if (older && !before) return;
    const valid = () => current(workspace, rev) && selectedId === id && threadRevision === thread;
    historyBusy = true; historyError = ''; changed();
    const work = (async () => {
      try {
        await start(); if (!valid()) return;
        await joinConversation(id); if (!valid()) return;
        const epoch = socketEpoch;
        const data = await request('chat:history', { conversationId: id, limit: 50, ...(before ? { before } : {}) });
        if (!valid() || epoch !== socketEpoch) return;
        if (!Array.isArray(data?.messages) || data.messages.some(message => message.conversationId !== id || message.workspaceId !== workspace)) throw new Error('The service returned messages for a different conversation. Please retry.');
        if (data.nextCursor != null && (!UUID.test(data.nextCursor) || data.nextCursor === before)) throw new Error('The service repeated a message page. Please retry.');
        const firstPage = !historyLoaded;
        messages = mergeMessages(messages, data.messages);
        if (!older) showLatest(id);
        if (older || firstPage) cursor = data.nextCursor || null;
        historyLoaded = true;
      } catch (error) {
        if (valid()) { historyError = chatErrorText(error); if (error.code === 'FORBIDDEN') { messages = []; joinedId = null; historyLoaded = false; } }
      } finally {
        if (valid()) { historyBusy = false; historyPending = null; changed(); if (refreshQueued) { refreshQueued = false; void history(); } }
      }
    })();
    historyPending = work;
    return work;
  }

  function openConversation(id) {
    if (!(conversations || []).some(item => item.id === id)) return;
    const previous = joinedId;
    clearThread(); selectedId = id; mobileThread = true;
    if (previous !== id) leave('conversation', previous);
    changed(); void history();
  }

  // Resolves true once the server confirmed the message; a retry of the same
  // text reuses its clientMessageId, so an unconfirmed send is never doubled.
  async function send(text) {
    if (sendBusy || historyBusy || !historyLoaded || historyError || !selectedId || !can('chat.write')) return false;
    const id = selectedId, workspace = workspaceId, rev = revision, thread = threadRevision;
    const body = String(text || '').trim();
    if (!body || body.length > 4000) { sendError = 'Write a message between 1 and 4,000 characters.'; changed(); return false; }
    const previous = pendingSends.get(id);
    const pending = previous && previous.body === body ? previous : { conversationId: id, body, clientMessageId: crypto.randomUUID() };
    pendingSends.set(id, pending); sendBusy = true; sendError = ''; changed();
    const valid = () => current(workspace, rev) && selectedId === id && threadRevision === thread;
    let sent = false;
    try {
      await start(); if (!valid()) return false;
      await joinConversation(id); if (!valid()) return false;
      const result = await request('chat:send', pending);
      if (!valid()) return false;
      if (result?.message?.conversationId !== id || result.message.workspaceId !== workspace || result.message.id !== pending.clientMessageId) throw new Error('The service did not confirm this message. Retry to check delivery.');
      messages = mergeMessages(messages, [result.message]);
      showLatest(id);
      pendingSends.delete(id); sent = true;
    } catch (error) { if (valid()) sendError = chatErrorText(error); }
    finally { if (valid()) { sendBusy = false; changed(); } }
    return sent;
  }

  async function createConversation(rawName, memberIds) {
    if (createBusy || !workspaceId || !can('chat.write')) return false;
    const name = String(rawName || '').trim();
    if (!name || name.length > 100) { createError = 'Give the conversation a name between 1 and 100 characters.'; changed(); return false; }
    const workspace = workspaceId, rev = revision;
    createBusy = true; createError = ''; changed();
    try {
      const data = await call(`/api/workspaces/${encodeURIComponent(workspace)}/conversations`, { method: 'POST', body: { name, type: 'CHANNEL', memberIds: (memberIds || []).map(String) } });
      if (!current(workspace, rev)) return false;
      if (!UUID.test(data?.conversation?.id)) throw new Error('The service did not return the new conversation. Please retry.');
      const conversation = data.conversation;
      conversations = [...(conversations || []).filter(item => item.id !== conversation.id), conversation];
      listError = null; createBusy = false;
      openConversation(conversation.id);
      return true;
    } catch (error) {
      if (current(workspace, rev)) createError = NOT_CONNECTED.includes(error.status) ? 'Starting conversations is not connected yet. Your draft is kept here so you can retry.' : chatErrorText(error);
    } finally { if (workspaceId === workspace && createBusy) { createBusy = false; changed(); } }
    return false;
  }

  function scheduleHistory() {
    if (!selectedId || refreshTimer) return;
    refreshTimer = setTimeout(() => { refreshTimer = null; void history(); }, 150);
  }

  // Analytics joins an authorized room and refetches on analytics:changed.
  function joinAnalytics() { if (analyticsId && socket?.connected) void request('room:join', { scope: 'analytics', id: analyticsId }).catch(() => {}); }
  function watchAnalytics(id) {
    const next = id ? String(id) : null;
    if (next === analyticsId) return;
    const previous = analyticsId; analyticsId = next;
    leave('analytics', previous);
    joinAnalytics();
  }

  function attachSocket(instance) {
    socket = instance;
    const mine = () => socket === instance;
    socket.on('analytics:changed', event => { if (mine() && event?.workspaceId === analyticsId) onAnalyticsChanged(event.workspaceId); });
    socket.on('connect', () => {
      if (!mine()) return;
      setTimeout(joinAnalytics, 0);
      socketEpoch++; requestQueue = Promise.resolve(); joinedId = null; joining = null; messages = []; cursor = null; historyLoaded = false;
      connection = 'connected'; connectionError = '';
      if (selectedId) scheduleHistory();
      changed();
    });
    socket.on('disconnect', () => { if (!mine()) return; socketEpoch++; joinedId = null; joining = null; connection = 'offline'; connectionError = 'The connection was interrupted. Reconnect to continue.'; changed(); });
    socket.on('connect_error', error => { if (!mine()) return; connection = 'offline'; connectionError = chatErrorText(error); changed(); });
    socket.on('session:ended', event => {
      if (!mine()) return;
      revision++; clearThread(); pendingSends.clear(); conversations = null;
      connection = 'offline'; connectionError = chatErrorText(event);
      changed(); onSessionEnded();
    });
    socket.on('room:revoked', event => {
      if (!mine() || event?.scope !== 'conversation' || event.id !== selectedId) return;
      threadRevision++; messages = []; historyLoaded = false; historyBusy = false; historyPending = null; joinedId = null;
      historyError = 'Access to this conversation has changed. Choose another conversation.';
      sendBusy = false; sendError = ''; pendingSends.delete(selectedId);
      changed();
    });
    socket.on('resource:changed', event => {
      if (!mine() || event?.scope !== 'conversation' || event.id !== selectedId || event.entity !== 'message') return;
      if (event.operation === 'deleted') { messages = messages.filter(message => message.id !== event.entityId); if (cursor === event.entityId) { cursor = null; historyLoaded = false; } changed(); }
      scheduleHistory();
    });
    socket.on('sync:required', () => {
      if (!mine()) return;
      if (analyticsId) onAnalyticsChanged(analyticsId);
      if (selectedId) scheduleHistory();
      if (workspaceId && can('chat.read')) void loadConversations();
    });
    socket.on('notifications:changed', () => { if (mine() && userId() !== null) onNotifications(); });
  }

  async function start() {
    if (userId() === null) throw new Error('Sign in to connect to chat.');
    if (socket?.connected) return socket;
    if (socketLoading) return socketLoading;
    connection = 'connecting'; connectionError = '';
    const accountId = userId();
    const work = (async () => {
      const io = await connect();
      if (userId() !== accountId) throw new Error('The account has changed.');
      if (!socket) attachSocket(io('/', { path: '/socket.io', transports: ['websocket'], autoConnect: false }));
      const target = socket;
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => done(Object.assign(new Error('The connection took too long.'), { code: 'TIMEOUT' })), 12000);
        const connected = () => done();
        const failed = error => done(error);
        function done(error) { clearTimeout(timer); target.off('connect', connected); target.off('connect_error', failed); error ? reject(error) : resolve(); }
        target.once('connect', connected); target.once('connect_error', failed); target.connect();
      });
      return socket;
    })();
    socketLoading = work;
    try { return await work; }
    catch (error) { if (userId() === accountId) { connection = 'offline'; connectionError = chatErrorText(error); changed(); } throw error; }
    finally { if (socketLoading === work) socketLoading = null; }
  }

  function stop() {
    revision++; clearThread(); pendingSends.clear(); conversations = null; access = null; workspaceId = null; owner = null; listBusy = false; listError = null;
    clearTimeout(refreshTimer); refreshTimer = null; createBusy = false; createError = ''; analyticsId = null;
    const previous = socket; socket = null; previous?.disconnect(); socketLoading = null; connection = 'idle'; connectionError = '';
    changed();
  }

  return {
    snapshot, setWorkspace, enter, loadConversations, openConversation, history, send, createConversation, watchAnalytics, start, stop,
    back() { mobileThread = false; changed(); },
    clearCreateError() { if (createError) { createError = ''; changed(); } },
    async reconnect() { try { await start(); await history(); } catch { /* shown as connectionError */ } },
  };
}
