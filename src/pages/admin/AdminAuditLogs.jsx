import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { adminAPI, getErrorMessage } from "@/services/api";
import AdminShell from "@/components/layout/AdminShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import Spinner from "@/components/ui/Spinner";

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getAuditLogs({
        limit: 100,
        action: actionFilter.trim() || undefined,
      });
      setLogs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load audit logs"));
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminShell
      title="Audit Trail"
      subtitle="Track every administrative edit, pause/resume, kick, settings update, and upload"
      actions={
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      }
    >
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">
            Audit Entries ({logs.length})
          </h2>
          <Input
            placeholder="Exact action (e.g. quiz.pause)"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-9 sm:w-64"
          />
        </CardHeader>

        <CardBody>
          {loading ? (
            <Spinner label="Loading audit log..." className="py-12" />
          ) : logs.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No matching audit logs found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Time</th>
                    <th className="py-2.5 pr-4">Actor</th>
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Target</th>
                    <th className="py-2.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((entry) => (
                    <tr key={entry.ID ?? entry.id}>
                      <td className="py-2.5 pr-4 text-xs text-slate-500">
                        {new Date(entry.CreatedAt || entry.created_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4 text-xs font-medium text-slate-800">
                        {entry.actor_email || `User #${entry.actor_id}`}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="default">{entry.action}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                        {entry.target_type} #{entry.target_id}
                      </td>
                      <td className="py-2.5 font-mono text-[11px] text-slate-500">
                        {entry.details_json
                          ? JSON.stringify(entry.details_json)
                          : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </AdminShell>
  );
}
