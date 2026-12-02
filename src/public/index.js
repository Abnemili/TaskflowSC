import DesignSystem from './DesignSystem';
import { AdminCheck, SessionCheck } from './Gates';
import Landing from './Landing';
import Legal from './Legal';
import Status from './Status';

// Pages anyone can open, by page id.
export const publicPages = {
  home: Landing, '03': Legal, '04': Legal, '05': Status, '36': DesignSystem, session: SessionCheck, 'admin-check': AdminCheck,
};
