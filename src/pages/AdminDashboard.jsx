import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart2,
  ClipboardList,
  Edit3,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { adminAPI, getErrorMessage } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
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

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("users");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [users, setUsers] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);

  // Create User Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    email: "",
    full_name: "",
    password: "",
    user_type: "student",
  });

  // Edit User Modal
  const [editUserTarget, setEditUserTarget] = useState(null);
  const [editUserForm, setEditUserForm] = useState({
    email: "",
    user_type: "student",
    password: "",
  });

  // Edit Quiz Event Modal
  const [editQuizTarget, setEditQuizTarget] = useState(null);
  const [editQuizName, setEditQuizName] = useState("");

  // Edit Result Modal
  const [editResultTarget, setEditResultTarget] = useState(null);
  const [editResultScore, setEditResultScore] = useState("");

  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, qRes, rRes] = await Promise.all([
        adminAPI.getUsers(true),
        adminAPI.getQuizEvents(true),
        adminAPI.getEventResults(true),
      ]);
      setUsers(Array.isArray(uRes.data) ? uRes.data : []);
      setQuizzes(Array.isArray(qRes.data) ? qRes.data : []);
      setResults(Array.isArray(rRes.data) ? rRes.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load admin datasets"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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
      setNewUser({
        email: "",
        full_name: "",
        password: "",
        user_type: "student",
      });
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create user"));
    } finally {
      setSaving(false);
    }
  };

  const openEditUser = (u) => {
    setEditUserTarget(u);
    setEditUserForm({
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
      email: editUserForm.email.trim(),
      user_type: editUserForm.user_type,
    };
    if (editUserForm.password.trim()) {
      payload.password = editUserForm.password;
    }

    setSaving(true);
    try {
      await adminAPI.updateUser(id, payload);
      toast.success("User updated");
      setEditUserTarget(null);
      loadAll();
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
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete user"));
    }
  };

  const handleRestoreUser = async (u) => {
    const id = u.ID ?? u.id;
    try {
      await adminAPI.updateUser(id, { deleted_at: null });
      toast.success("User restored");
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to restore user"));
    }
  };

  const openEditQuiz = (q) => {
    setEditQuizTarget(q);
    setEditQuizName(q.quiz_event_name || "");
  };

  const handleUpdateQuiz = async (e) => {
    e.preventDefault();
    if (!editQuizTarget) return;
    const id = editQuizTarget.ID ?? editQuizTarget.id;
    setSaving(true);
    try {
      await adminAPI.updateQuizEvent(id, {
        quiz_event_name: editQuizName.trim(),
      });
      toast.success("Quiz updated");
      setEditQuizTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update quiz"));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuiz = async (q) => {
    const id = q.ID ?? q.id;
    if (!window.confirm(`Soft-delete quiz "${q.quiz_event_name}"?`)) return;
    try {
      await adminAPI.deleteQuizEvent(id);
      toast.success("Quiz deleted");
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete quiz"));
    }
  };

  const handleRestoreQuiz = async (q) => {
    const id = q.ID ?? q.id;
    try {
      await adminAPI.updateQuizEvent(id, { deleted_at: null });
      toast.success("Quiz restored");
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to restore quiz"));
    }
  };

  const openEditResult = (r) => {
    setEditResultTarget(r);
    setEditResultScore(String(r.exp_score ?? 0));
  };

  const handleUpdateResult = async (e) => {
    e.preventDefault();
    if (!editResultTarget) return;
    const id = editResultTarget.ID ?? editResultTarget.id;
    setSaving(true);
    try {
      await adminAPI.updateEventResult(id, {
        exp_score: Number(editResultScore),
      });
      toast.success("Result score updated");
      setEditResultTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update result"));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteResult = async (r) => {
    const id = r.ID ?? r.id;
    if (!window.confirm(`Soft-delete result #${id}?`)) return;
    try {
      await adminAPI.deleteEventResult(id);
      toast.success("Result deleted");
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete result"));
    }
  };

  const handleRestoreResult = async (r) => {
    const id = r.ID ?? r.id;
    try {
      await adminAPI.updateEventResult(id, { deleted_at: null });
      toast.success("Result restored");
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to restore result"));
    }
  };

  const query = search.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (!query) return true;
    return (
      (u.email || "").toLowerCase().includes(query) ||
      (u.user_details?.full_name || "").toLowerCase().includes(query) ||
      (u.user_type || "").toLowerCase().includes(query)
    );
  });

  const filteredQuizzes = quizzes.filter((q) => {
    if (!query) return true;
    return (
      (q.quiz_event_name || "").toLowerCase().includes(query) ||
      (q.channel_code || "").toLowerCase().includes(query) ||
      (q.status || "").toLowerCase().includes(query)
    );
  });

  const filteredResults = results.filter((r) => {
    if (!query) return true;
    return (
      (r.user?.email || "").toLowerCase().includes(query) ||
      (r.user?.user_details?.full_name || "").toLowerCase().includes(query) ||
      (r.quiz_event?.quiz_event_name || "").toLowerCase().includes(query)
    );
  });

  return (
    <PageShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-500">
            Manage platform users, quiz events, and scored results
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={loadAll}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create User
          </Button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total Users
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {users.length}
              </p>
            </div>
            <div className="rounded-lg bg-rose-50 p-2.5 text-rose-600">
              <Users className="h-5 w-5" />
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Quiz Events
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {quizzes.length}
              </p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
              <ClipboardList className="h-5 w-5" />
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Event Results
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {results.length}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
              <BarChart2 className="h-5 w-5" />
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { id: "users", label: `Users (${users.length})` },
              { id: "quizzes", label: `Quiz Events (${quizzes.length})` },
              { id: "results", label: `Results (${results.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Input
            placeholder="Filter records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 sm:w-64"
          />
        </CardHeader>

        <CardBody>
          {loading ? (
            <Spinner label="Loading platform records..." className="py-12" />
          ) : activeTab === "users" ? (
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
                  {filteredUsers.map((u) => {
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
                            {deleted ? "Deleted" : "Active"}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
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
                                title="Restore User"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteUser(u)}
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                title="Delete User"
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
          ) : activeTab === "quizzes" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">ID</th>
                    <th className="py-2.5 pr-4">Title</th>
                    <th className="py-2.5 pr-4">Channel</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">State</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuizzes.map((q) => {
                    const id = q.ID ?? q.id;
                    const deleted = isSoftDeleted(q);
                    return (
                      <tr
                        key={id}
                        className={deleted ? "bg-slate-50/70 opacity-65" : ""}
                      >
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">
                          {id}
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {q.quiz_event_name}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                          {q.channel_code}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={q.status}>{q.status}</Badge>
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={deleted ? "danger" : "active"}>
                            {deleted ? "Deleted" : "Active"}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link to={`/quiz/${id}/results`}>
                              <Button variant="ghost" size="sm" title="Results">
                                <BarChart2 className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditQuiz(q)}
                              title="Edit Quiz"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            {deleted ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRestoreQuiz(q)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteQuiz(q)}
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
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
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">ID</th>
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Quiz Event</th>
                    <th className="py-2.5 pr-4">Score</th>
                    <th className="py-2.5 pr-4">State</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredResults.map((r) => {
                    const id = r.ID ?? r.id;
                    const deleted = isSoftDeleted(r);
                    return (
                      <tr
                        key={id}
                        className={deleted ? "bg-slate-50/70 opacity-65" : ""}
                      >
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">
                          {id}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-900">
                          {r.user?.user_details?.full_name ||
                            r.user?.email ||
                            `User #${r.user_id}`}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-700">
                          {r.quiz_event?.quiz_event_name ||
                            `Quiz #${r.quiz_event_id}`}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-indigo-700">
                          {r.exp_score}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={deleted ? "danger" : "active"}>
                            {deleted ? "Deleted" : "Active"}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditResult(r)}
                              title="Edit Score"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            {deleted ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRestoreResult(r)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteResult(r)}
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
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
            onChange={(e) =>
              setNewUser((p) => ({ ...p, email: e.target.value }))
            }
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
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Role
            </label>
            <select
              value={newUser.user_type}
              onChange={(e) =>
                setNewUser((p) => ({ ...p, user_type: e.target.value }))
              }
              className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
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
        title="Edit User"
      >
        <form onSubmit={handleUpdateUser} className="space-y-4">
          <Input
            label="Email"
            type="email"
            required
            value={editUserForm.email}
            onChange={(e) =>
              setEditUserForm((p) => ({ ...p, email: e.target.value }))
            }
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Role
            </label>
            <select
              value={editUserForm.user_type}
              onChange={(e) =>
                setEditUserForm((p) => ({ ...p, user_type: e.target.value }))
              }
              className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <Input
            label="New Password (optional)"
            type="password"
            placeholder="Leave blank to keep existing"
            value={editUserForm.password}
            onChange={(e) =>
              setEditUserForm((p) => ({ ...p, password: e.target.value }))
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

      {/* Edit Quiz Modal */}
      <Modal
        open={Boolean(editQuizTarget)}
        onClose={() => setEditQuizTarget(null)}
        title="Edit Quiz Event"
      >
        <form onSubmit={handleUpdateQuiz} className="space-y-4">
          <Input
            label="Quiz Name"
            required
            value={editQuizName}
            onChange={(e) => setEditQuizName(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditQuizTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Result Modal */}
      <Modal
        open={Boolean(editResultTarget)}
        onClose={() => setEditResultTarget(null)}
        title="Edit Result Score"
      >
        <form onSubmit={handleUpdateResult} className="space-y-4">
          <Input
            label="Score"
            type="number"
            required
            value={editResultScore}
            onChange={(e) => setEditResultScore(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditResultTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Score
            </Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
