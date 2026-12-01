import Account from './account/Account';
import Friends from './account/Friends';
import Profile from './account/Profile';
import Notifications from './activity/Notifications';
import Admin from './admin/Admin';
import ApiTokens from './manage/ApiTokens';
import Assistant from './manage/Assistant';
import Invite from './manage/Invite';
import MemberProfile from './manage/MemberProfile';
import Members from './manage/Members';
import Roles from './manage/Roles';
import WorkspaceSettings from './manage/WorkspaceSettings';
import Calendar from './planning/Calendar';
import Goals from './planning/Goals';
import CreateSpace from './spaces/CreateSpace';
import Spaces from './spaces/Spaces';
import Analytics from './team/Analytics';
import Chat from './team/Chat';
import MyTasks from './work/MyTasks';
import PersonalDashboard from './work/PersonalDashboard';
import ProjectDetail from './work/ProjectDetail';
import Projects from './work/Projects';
import TaskDetail from './work/TaskDetail';
import TeamDashboard from './work/TeamDashboard';

// Every signed-in page, by page id. Since stage 4 the whole signed-in app is
// React; public pages (landing, legal, status, design system) move in stage 5.
export const screens = {
  '06': Spaces, '07': PersonalDashboard, '08': MyTasks, '09': Goals, '10': Calendar, '11': TeamDashboard, '12': Projects,
  '13': ProjectDetail, '14': TaskDetail, '15': Members, '16': Chat, '17': Analytics, '18': Assistant, '20': Roles,
  '21': WorkspaceSettings, '22': Profile, '23': Account, '24': Friends, '25': Notifications, '26': ApiTokens,
  '27': CreateSpace, '28': Projects, '29': MyTasks, '30': Invite, '34': Admin, '37': MemberProfile,
};
