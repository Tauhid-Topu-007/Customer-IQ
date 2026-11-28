import { useAuth } from "../context/AuthContext.jsx";
import { PageHead, Panel } from "../components/ui.jsx";

export default function Settings() {
  const { user } = useAuth();
  return (
    <>
      <PageHead title="Settings" />
      <Panel title="Your account">
        <dl className="grid max-w-md grid-cols-[8rem_1fr] gap-y-2 text-sm">
          <dt className="text-muted">Name</dt><dd>{user.name}</dd>
          <dt className="text-muted">Email</dt><dd>{user.email}</dd>
          <dt className="text-muted">Role</dt><dd>{user.role}</dd>
        </dl>
        <p className="mt-4 text-sm text-muted">Organization management and invitations are on the roadmap.</p>
      </Panel>
    </>
  );
}
