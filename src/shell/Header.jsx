import { Link } from 'react-router-dom';
import AccountMenu from './AccountMenu';
import Icon from './Icon';
import { act } from '../app/store';
import { isPersonalPage, RoleBadge } from './shared';

const TODAY = new Intl.DateTimeFormat('en', { weekday: 'long', day: '2-digit', month: 'short' }).format(new Date()).toUpperCase();

export default function Header({ frame }) {
  const { id, title: pageTitle, entity, projectName, workspace, unread, menuOpen } = frame;
  const personal = isPersonalPage(id);
  const place = id === '34' ? 'Platform admin' : personal ? 'Personal space' : workspace?.name || 'Your spaces';
  const title = id === '34' ? (entity ? 'Account details' : 'User administration')
    : id === '13' ? projectName || 'Project details' : pageTitle;
  return <header className="app-header">
    <div className="app-breadcrumb">
      <button className="menu-button app-menu" type="button" onClick={() => act('menu')} aria-label="Open navigation" aria-controls="app-sidebar" aria-expanded={menuOpen}><Icon name="menu" size={20} /></button>
      {place.toLowerCase() === title.toLowerCase() ? <strong>{title}</strong> : <><span>{place}</span><b>/</b><strong>{title}</strong></>}
    </div>
    <div className="app-header-right">
      {!personal && workspace?.roleName && <RoleBadge role={workspace.roleName} />}
      <span className="today-label">{TODAY}</span>
      <Link className="header-alert" to="/notifications" aria-label="Notifications"><Icon name="♧" />{unread > 0 && <i className="bell-count">{unread > 9 ? '9+' : unread}</i>}</Link>
      <AccountMenu frame={frame} />
    </div>
  </header>;
}
