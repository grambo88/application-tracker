import { EmailTriageList } from "@/components/EmailTriageList";

export default function InboxPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Inbox</h1>
        <p className="text-sm text-slate-500">
          Emails detected from your inbox sync, grouped by whether they still need a decision.
        </p>
      </div>
      <EmailTriageList />
    </div>
  );
}
