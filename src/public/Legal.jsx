import Footer from './Footer';
import PublicNav from './PublicNav';

// Privacy policy and terms. Keep them accurate to what the app does: the
// subject rejects placeholder or wrong legal pages.
function Privacy() {
  return <>
    <h2>Who we are</h2><p>TaskFlow is a work-management web application built by a four-person student team as part of the 42 curriculum (ft_transcendence). It is run for learning and demonstration, not as a commercial service. Questions about this policy can be raised with the team through the project repository.</p>
    <h2>What we collect</h2><ul>
      <li><b>Account details:</b> your username, email address and a salted, hashed password (we never store the password itself). If you sign in with Google or GitHub, we receive your verified email address and name from that provider.</li>
      <li><b>Profile:</b> the display name, bio, avatar and banner you choose to add. Avatars are re-encoded as a 256×256 PNG and banners as a 1600×500 WebP, both with their metadata removed.</li>
      <li><b>Your work:</b> workspaces, projects, tasks, comments, chat messages, goals, roles and invitations you create, plus documents you add to the knowledge assistant and the questions you ask it.</li>
      <li><b>Activity signals:</b> friend requests, notifications, and a “last seen” time updated every 30 seconds while TaskFlow is open, used only to show friends whether you are online.</li>
      <li><b>Technical logs:</b> request paths, response status, timing and IP address, used to keep the service secure and working.</li></ul>
    <h2>Cookies and browser storage</h2><ul>
      <li><b>taskflow_session</b>: a secure, HTTP-only cookie that keeps you signed in. It expires after 24 hours or when you log out.</li>
      <li><b>taskflow_known</b>: a small marker that tells the app a session may exist, so it can load your account.</li>
      <li><b>Local storage</b> remembers your sidebar state, board or list view and last-opened workspace on this device. We use no advertising or third-party tracking cookies.</li></ul>
    <h2>How we use it</h2><p>Only to run TaskFlow: to sign you in, show your work to the people you share it with, send notifications, answer assistant questions from your workspace’s documents, and protect the service against abuse (for example with rate limits). We do not sell your data or use it for advertising.</p>
    <h2>Who can see your data</h2><ul>
      <li>Members of a workspace see that workspace’s projects, tasks, chat and members according to their role. Private projects are visible only to their members.</li>
      <li>Signed-in users can see your public profile (username, display name, bio, avatar, banner). Only accepted friends see your online status.</li>
      <li>Platform administrators can view, edit and delete accounts to operate the service.</li>
      <li>Assistant questions are answered by a model that runs on the TaskFlow server itself; your documents and questions are not sent to an outside AI provider.</li></ul>
    <h2>How long we keep it</h2><ul>
      <li>Account and workspace data: until you delete it, or delete your account.</li>
      <li>Sessions: 24 hours. Technical logs: 30 days. Database backups: 7 days, after which older copies are deleted automatically.</li></ul>
    <h2>Your choices and rights</h2><p>You can update your profile, replace or remove your avatar and banner, remove friends and revoke API tokens at any time; to leave a workspace, ask its owner or an admin to remove you. You can permanently delete your account under Account settings; this removes your account, sessions and memberships, and deletes workspaces you own. You may also ask the team for a copy of your data.</p>
    <h2>Security</h2><p>All connections use HTTPS. Passwords are hashed, API tokens are stored only as hashes, and access to every workspace is checked on the server for each request.</p>
    <h2>Changes</h2><p>If this policy changes, the date below is updated. Last updated: 25 November 2026.</p>
  </>;
}

function Terms() {
  return <>
    <h2>About these terms</h2><p>By creating an account or using TaskFlow you agree to these terms. TaskFlow is a student project built for the 42 curriculum and is provided for learning and demonstration.</p>
    <h2>Your account</h2><ul>
      <li>Use your own details and keep your password private. You are responsible for activity under your account.</li>
      <li>Do not share your session or API tokens. Revoke a token immediately if it is exposed.</li>
      <li>Administrator rights are granted only by the team running the service.</li></ul>
    <h2>Workspaces and roles</h2><ul>
      <li>The person who creates a workspace is its owner. Owners and members with the right permissions can invite people, change roles and remove members.</li>
      <li>Removing a member ends their access and revokes their API tokens for that workspace. Deleting a workspace permanently deletes its projects, tasks and other contents for every member.</li></ul>
    <h2>Your content</h2><p>You keep ownership of what you add. You allow TaskFlow to store and display it to the people you share it with, and to index documents you add so the assistant can answer questions about them. Only add content you have the right to share.</p>
    <h2>Acceptable use</h2><ul>
      <li>Do not try to access another person’s account or workspace, bypass permissions, or probe the service for vulnerabilities.</li>
      <li>Do not overload the service: the public API and sign-in are rate limited, and abusive traffic is blocked.</li>
      <li>Do not upload unlawful, harmful or infringing content, or use TaskFlow to harass others.</li></ul>
    <h2>The knowledge assistant</h2><p>Assistant answers are generated from your workspace’s documents and include their sources. They can still be incomplete or wrong, so check important facts against the cited documents. When the documents do not contain an answer, the assistant says so.</p>
    <h2>Availability</h2><p>TaskFlow is provided “as is”, without guarantees of availability or fitness for a particular purpose. Features may change, and the service may be paused for maintenance. Keep your own copy of anything critical.</p>
    <h2>Ending access</h2><p>You can delete your account at any time. Accounts or workspaces that break these terms or the law may be suspended or removed.</p>
    <h2>Changes</h2><p>We may update these terms; the date below shows the latest version. Last updated: 22 November 2026.</p>
  </>;
}

export function PublicFrame({ page, children }) {
  return <><PublicNav page={page} />{children}<Footer signed={Boolean(page.username)} /></>;
}

export default function Legal({ page }) {
  const privacy = page.id === '03';
  return <PublicFrame page={page}><main className="legal-page"><span className="eyebrow">TASKFLOW INFORMATION</span><h1>{privacy ? 'Privacy policy' : 'Terms of service'}<em>.</em></h1>
    <div className="legal-copy">{privacy ? <Privacy /> : <Terms />}</div><a className="under-link" href="#/home">← Back to home</a></main></PublicFrame>;
}
