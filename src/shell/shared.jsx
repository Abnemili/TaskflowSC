const PERSONAL_PAGES = new Set(['06', '07', '08', '09', '10', '22', '23', '24', '25']);

export const isPersonalPage = id => PERSONAL_PAGES.has(String(id));
export const initials = value => String(value || '?').trim().split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();

export function RoleBadge({ role }) {
  const label = role || 'Member';
  return <span className={`role-badge${/owner|admin|hr/i.test(label) ? ' role-hr' : ''}`}>{label}</span>;
}
