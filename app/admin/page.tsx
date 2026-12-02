import { AdminPanel } from "@/components/admin-panel";
import { AuditLog } from "@/components/audit-log";

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <p className="text-sm text-stone-500 mt-1">
          Role check is server-side. Non-admin users see an empty-state and cannot perform admin actions.
        </p>
      </div>
      <AdminPanel />
      <AuditLog />
    </div>
  );
}
