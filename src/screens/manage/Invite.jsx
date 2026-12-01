import { useEffect, useRef, useState } from 'react';
import { EmptyPage, PageHead } from '../work/ui';
import InviteForm from './InviteForm';
import { Guide, SecretBox } from './parts';

export default function Invite({ work }) {
  const [token, setToken] = useState('');
  const tokenBox = useRef(null);
  useEffect(() => { if (token) tokenBox.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [token]);
  useEffect(() => setToken(''), [work.activeWs]);
  if (!work.activeWs) return <EmptyPage kicker="INVITE" title="Invite teammates" note="Open one of your workspaces to invite its people." to="/spaces" cta="Go to your spaces" icon="＋" />;
  const ws = work.workspace, name = ws?.ws?.name || 'this workspace';
  const canInvite = (ws?.perms || []).includes('members.invite');
  return <>
    <PageHead kicker="INVITE" title="Grow your team" sub={`Bring someone into ${name}. They join as a member and keep their own personal space.`} />
    <div className="invite-layout">
      <section className="panel"><div className="panel-title"><div><span className="eyebrow">NEW INVITATION</span><h2>Invite by email</h2></div></div>
        {canInvite ? <><InviteForm workspaceId={work.activeWs} label="+ Create invitation" onToken={setToken} /><p className="permission-note">Invitations last 24 hours.</p></>
          : <p className="panel-empty">Inviting is not available for your role. It needs the members.invite permission, which this workspace does not currently grant you.</p>}
      </section>
      <Guide pose="point" prop="pencil" kicker="HOW IT WORKS" className="tf-guide-side" title="Three quiet steps"
        steps={[['Create the invitation', 'Choose their email and the role they start with.'], ['Copy the token', 'It appears once, here, and expires after 24 hours.'], ['They join', `They paste it on the Create a space screen and land in ${name}.`]]} />
    </div>
    {token && <div ref={tokenBox}><SecretBox kicker="INVITATION TOKEN" note="Send this to your teammate. It is shown once and expires in 24 hours." label="Invitation token" value={token} copied="Invitation token copied." /></div>}
  </>;
}
