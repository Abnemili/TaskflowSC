import { Guide } from '../manage/parts';
import { PageHead } from '../work/ui';
import FirstSteps from './FirstSteps';

export default function CreateSpace() {
  return <>
    <PageHead kicker="WORKSPACE" title="Create a space" sub="Start a team workspace, or join one with an invitation." />
    <Guide pose="point" title="Two ways in" steps={[['Start your own', 'Name the workspace. You become its owner and can invite your team.'], ['Join with a token', 'Paste the invitation token a teammate sent you. It works for 24 hours.']]} />
    <FirstSteps />
  </>;
}
