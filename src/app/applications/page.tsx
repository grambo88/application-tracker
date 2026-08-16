import { ApplicationsTable } from "@/components/ApplicationsTable";

export default function ApplicationsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Applications</h1>
        <p className="text-sm text-slate-500">
          Every role you&apos;re tracking, whether added manually or detected from your inbox.
        </p>
      </div>
      <ApplicationsTable />
    </div>
  );
}
