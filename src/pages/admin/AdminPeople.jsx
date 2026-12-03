import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Edit3,
  Eye,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { adminAPI, getErrorMessage } from "@/services/api";
import AdminShell from "@/components/layout/AdminShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";

function isSoftDeleted(record) {
  const del = record?.DeletedAt ?? record?.deleted_at;
  if (!del) return false;
  if (typeof del === "string") return true;
  if (typeof del === "object") return Boolean(del.Valid);
  return Boolean(del);
}

export default function AdminPeople() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    email: "",
    full_name: "",
    password: "",
    user_type: "student",
  });

  const [editUserTarget, setEditUserTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    email: "",
    user_type: "student",
    password: "",
  });

  const [inspectorData, setInspectorData] = useState(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getUsers(true);
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load users"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAPI.createUser({
        email: newUser.email.trim(),
        full_name: newUser.full_name.trim(),
        password: newUser.password,
        user_type: newUser.user_type,
      });
      toast.success("User created");
      setCreateOpen(false);
      setNewUser({ email: "", full_name: "", password: "", user_type: "student" });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create user"));
    } finally {
      setSaving(false);
    }
  };

  const openEditUser = (u) => {
    setEditUserTarget(u);
    setEditForm({
      email: u.email || "",
      user_type: u.user_type || "student",
      password: "",
    });
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editUserTarget) return;
    const id = editUserTarget.ID ?? editUserTarget.id;
    const payload = {
      email: editForm.email.trim(),
      user_type: editForm.user_type,
    };
    if (editForm.password.trim()) {
      payload.password = editForm.password;
    }

    setSaving(true);
    try {
      await adminAPI.updateUser(id, payload);
      toast.success("User updated");
      setEditUserTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update user"));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (u) => {
    const id = u.ID ?? u.id;
    if (!window.confirm(`Soft-delete user ${u.email}?`)) return;
    try {
      await adminAPI.deleteUser(id);
      toast.success("User deleted");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete user"));
    }
  };

  const handleRestoreUser = async (u) => {
    const id = u.ID ?? u.id;
    try {
      await adminAPI.updateUser(id, { deleted_at: null });
      toast.success("User restored");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to restore user"));
    }
  };

  const openInspector = async (u) => {
    const id = u.ID ?? u.id;
    setInspectorLoading(true);
    setInspectorData({ user: u, hosted_quizzes: [], quiz_attempts: [] });
    try {
      const res = await adminAPI.getUserActivity(id);
      setInspectorData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to inspect user activity"));
    } finally {
      setInspectorLoading(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = users.filter((u) => {
    const deleted = isSoftDeleted(u);
    if (roleFilter === "deleted" && !deleted) return false;
    if (roleFilter !== "all" && roleFilter !== "deleted") {
      if (deleted || u.user_type !== roleFilter) return false;
    }
    if (!q) return true;
    return (
      (u.email || "").toLowerCase().includes(q) ||
      (u.user_details?.full_name || "").toLowerCase().includes(q)
    );
  });

  return (
    <AdminShell
      title="People & Role Directory"
      subtitle="Inspect user activity, assign roles, create accounts, and restore deleted profiles"
      actions={
        <>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create User
          </Button>
        </>
      }
    >
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { id: "all", label: `All (${users.length})` },
              { id: "admin", label: "Admins" },
              { id: "teacher", label: "Teachers" },
              { id: "student", label: "Students" },
              { id: "deleted", label: "Archived" },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setRoleFilter(pill.id)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  roleFilter === pill.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <Input
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 sm:w-64"
          />
        </CardHeader>

        <CardBody>
          {loading ? (
            <Spinner label="Loading accounts..." className="py-12" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">ID</th>
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">State</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((u) => {
                    const id = u.ID ?? u.id;
                    const deleted = isSoftDeleted(u);
                    return (
                      <tr
                        key={id}
                        className={deleted ? "bg-slate-50/70 opacity-65" : ""}
                      >
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">
                          {id}
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {u.user_details?.full_name || "-"}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-700">{u.email}</td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={u.user_type}>{u.user_type}</Badge>
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={deleted ? "danger" : "active"}>
                            {deleted ? "Archived" : "Active"}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openInspector(u)}
                              title="Inspect User Activity"
                            >
                              <Eye className="h-4 w-4 text-indigo-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditUser(u)}
                              title="Edit User"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            {deleted ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRestoreUser(u)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteUser(u)}
                                className="text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New User"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={newUser.full_name}
            onChange={(e) =>
              setNewUser((p) => ({ ...p, full_name: e.target.value }))
            }
          />
          <Input
            label="Email"
            type="email"
            required
            value={newUser.email}
            onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
          />
          <Input
            label="Password"
            type="password"
            required
            minLength={6}
            value={newUser.password}
            onChange={(e) =>
              setNewUser((p) => ({ ...p, password: e.target.value }))
            }
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Role
            </label>
            <select
              value={newUser.user_type}
              onChange={(e) =>
                setNewUser((p) => ({ ...p, user_type: e.target.value }))
              }
              className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Create User
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        open={Boolean(editUserTarget)}
        onClose={() => setEditUserTarget(null)}
        title="Edit Account"
      >
        <form onSubmit={handleUpdateUser} className="space-y-4">
          <Input
            label="Email"
            type="email"
            required
            value={editForm.email}
            onChange={(e) =>
              setEditForm((p) => ({ ...p, email: e.target.value }))
            }
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Role
            </label>
            <select
              value={editForm.user_type}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, user_type: e.target.value }))
              }
              className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <Input
            label="Reset Password (optional)"
            type="password"
            placeholder="Leave blank to keep existing"
            value={editForm.password}
            onChange={(e) =>
              setEditForm((p) => ({ ...p, password: e.target.value }))
            }
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditUserTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* User Activity Inspector Modal */}
      <Modal
        open={Boolean(inspectorData)}
        onClose={() => setInspectorData(null)}
        title={`User Activity · ${
          inspectorData?.user?.user_details?.full_name ||
          inspectorData?.user?.email ||
          ""
        }`}
        maxWidth="max-w-2xl"
      >
        {inspectorLoading ? (
          <Spinner label="Loading user activity..." className="py-10" />
        ) : (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1 text-sm">
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Hosted Quizzes ({inspectorData?.hosted_quizzes?.length || 0})
              </h4>
              {inspectorData?.hosted_quizzes?.length ? (
                <ul className="space-y-1.5">
                  {inspectorData.hosted_quizzes.map((q) => {
                    const qid = q.ID ?? q.id;
                    return (
                      <li
                        key={qid}
                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                      >
                        <div>
                          <span className="font-medium text-slate-900">
                            {q.quiz_event_name}
                          </span>
                          <Badge variant={q.status} className="ml-2">
                            {q.status}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Link
                            to={`/teacher/quiz/${qid}/host`}
                            className="text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            Host Room
                          </Link>
                          <Link
                            to={`/quiz/${qid}/results`}
                            className="text-xs font-semibold text-emerald-600 hover:underline"
                          >
                            Results
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No hosted quizzes.</p>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Quiz Attempts ({inspectorData?.quiz_attempts?.length || 0})
              </h4>
              {inspectorData?.quiz_attempts?.length ? (
                <ul className="space-y-1.5">
                  {inspectorData.quiz_attempts.map((a) => (
                    <li
                      key={a.ID ?? a.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <span>
                        {a.quiz_event?.quiz_event_name ||
                          `Quiz #${a.quiz_event_id}`}
                      </span>
                      <span className="font-semibold text-indigo-700">
                        {a.exp_score} pts
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No quiz attempts recorded.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
