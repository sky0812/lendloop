import { AdminPanel } from "@/components/admin-panel";

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Admin</h1>
      <p className="text-sm text-zinc-500">
        Visible to all signed-in users. All actions are rejected by Convex unless your role is admin.
        To grant admin, open the Convex dashboard and set users.role = &quot;admin&quot;.
      </p>
      <AdminPanel />
    </div>
  );
}
