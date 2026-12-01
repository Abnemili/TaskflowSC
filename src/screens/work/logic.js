// Task rules shared by the work screens. No React and no DOM, so they can be
// unit tested directly.
export const BOARD_STATUSES = [['TODO', 'To do'], ['IN_PROGRESS', 'In progress'], ['IN_REVIEW', 'In review'], ['DONE', 'Done']];
export const ALL_STATUSES = [...BOARD_STATUSES, ['CANCELLED', 'Cancelled']];
export const PRIORITIES = [['LOW', 'Low'], ['MEDIUM', 'Medium'], ['HIGH', 'High'], ['URGENT', 'Urgent']];

export function localDayKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

// Date-only deadlines keep their day; timestamps use the viewer's local day.
export function calendarDateKey(value) {
  if (!value) return '';
  const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T12:00:00` : value);
  if (!Number.isFinite(date.getTime())) return '';
  const key = localDayKey(date);
  return dateOnly && key !== value ? '' : key;
}

export const taskDueDay = task => calendarDateKey(Object.hasOwn(task, 'dueAt') ? task.dueAt : task.due);

// A due day as the API wants it: the end of that local day, so a task due
// today is not overdue until tomorrow. Past or malformed days give null.
export function taskDeadline(day, now = new Date()) {
  if (!day || calendarDateKey(day) !== day || day < localDayKey(now)) return null;
  const offset = -new Date(`${day}T23:59:59`).getTimezoneOffset(), minutes = Math.abs(offset);
  return `${day}T23:59:59${offset < 0 ? '-' : '+'}${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function shortDate(value) {
  const key = calendarDateKey(value);
  return key ? new Date(`${key}T12:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : 'No date';
}

export function statusClass(value) {
  const status = String(value || 'TODO').toUpperCase();
  if (status === 'DONE') return 'status-done';
  if (['IN_PROGRESS', 'PROGRESS', 'DOING'].includes(status)) return 'status-progress';
  if (status === 'IN_REVIEW') return 'status-review';
  if (['BLOCKED', 'CANCELLED'].includes(status)) return 'status-blocked';
  return 'status-todo';
}

export function statusLabel(value) {
  const status = String(value || 'TODO').toUpperCase();
  return ALL_STATUSES.find(([code]) => code === status)?.[1] ?? String(value).toLowerCase().replace(/_/g, ' ');
}

export function priorityLabel(value) {
  const text = String(value || 'MEDIUM').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const isOpen = task => task.status !== 'DONE' && task.status !== 'CANCELLED';

export function dueState(task, now = new Date()) {
  const key = taskDueDay(task);
  if (!key) return '';
  if (!isOpen(task)) return 'done';
  const today = localDayKey(now);
  if (key < today) return 'late';
  if (key === today) return 'today';
  return key <= localDayKey(new Date(now.getTime() + 6 * 86400000)) ? 'soon' : '';
}

export const flatTasks = groups => (groups || []).flatMap(group => group.tasks.map(task => ({ ...task, project: group.project })));

export function memberName(workspace, id) {
  if (!id) return 'Unassigned';
  const member = (workspace?.members || []).find(item => String(item.id) === String(id));
  return member?.user?.displayName || member?.user?.username || 'Unassigned';
}

// Assignees are membership IDs. Older responses omit assigneeId entirely.
export function assignedTo(tasks, memberId) {
  const available = Boolean(memberId) && tasks.every(task => Object.hasOwn(task, 'assigneeId'));
  return { available, tasks: available ? tasks.filter(task => String(task.assigneeId) === String(memberId)) : [] };
}

const dueSort = (a, b) => String(taskDueDay(a) || '9').localeCompare(String(taskDueDay(b) || '9'));
export const openFirst = tasks => tasks.slice().sort((a, b) => (a.status === 'DONE') - (b.status === 'DONE') || dueSort(a, b));

export function groupTasks(tasks, now = new Date()) {
  const bucket = task => {
    if (!isOpen(task)) return 'done';
    return dueState(task, now) || (taskDueDay(task) ? 'later' : 'none');
  };
  return [['late', 'Overdue'], ['today', 'Today'], ['soon', 'This week'], ['later', 'Later'], ['none', 'No date'], ['done', 'Done']]
    .map(([key, label]) => ({ key, label, tasks: tasks.filter(task => bucket(task) === key).sort(dueSort) }))
    .filter(group => group.tasks.length);
}

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
export function greeting(now = new Date()) {
  const hour = now.getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

// A workspace member matches a search by display name or username ("@" optional).
export function matchesMember(member, query) {
  const text = String(query || '').trim().replace(/^@/, '').toLowerCase();
  return !text || [member?.user?.displayName, member?.user?.username].some(value => String(value || '').toLowerCase().includes(text));
}
