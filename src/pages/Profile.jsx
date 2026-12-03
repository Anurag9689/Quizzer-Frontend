import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

export default function Profile() {
  const { currentUser, updateProfile } = useAuth();
  const details = currentUser?.user_details || {};

  const [fullName, setFullName] = useState(details.full_name || "");
  const [profession, setProfession] = useState(details.profession || "");
  const [department, setDepartment] = useState(details.department || "");
  const [briefIntro, setBriefIntro] = useState(details.brief_intro || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfile({
      full_name: fullName.trim(),
      profession: profession.trim() || null,
      department: department.trim() || null,
      brief_intro: briefIntro.trim() || null,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Profile updated");
  };

  return (
    <PageShell maxWidth="max-w-2xl">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Profile Settings</h1>
            <p className="text-sm text-slate-500">{currentUser?.email}</p>
          </div>
          <Badge variant={currentUser?.user_type}>{currentUser?.user_type}</Badge>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Profession / Role Title"
                type="text"
                placeholder="e.g. Computer Science Student"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
              />
              <Input
                label="Department / Organization"
                type="text"
                placeholder="e.g. CSE"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Brief Bio
              </label>
              <textarea
                rows={4}
                value={briefIntro}
                onChange={(e) => setBriefIntro(e.target.value)}
                placeholder="Share a short intro about your interests or subjects..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </PageShell>
  );
}
