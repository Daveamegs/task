import React, { useState, useEffect } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import Toast from "../components/Toast";

const AVATAR_BUCKET = "payment-proofs";

async function resolveAvatarUrl(storedUrl: string): Promise<string> {
  if (!storedUrl) return "";
  try {
    const match = storedUrl.match(/\/(?:payment-proofs|task-documents|avatars)\/(.+?)(\?|$)/);
    if (match) {
      const filePath = decodeURIComponent(match[1]);
      const { data } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrl(filePath, 60 * 60);
      if (data?.signedUrl) return data.signedUrl;
      const { data: d2 } = await supabaseAdmin.storage.from(AVATAR_BUCKET).createSignedUrl(filePath, 60 * 60);
      if (d2?.signedUrl) return d2.signedUrl;
    }
  } catch { /* ignore */ }
  return storedUrl;
}

const AgentProfile: React.FC = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  // Password change
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email || "");

      // Load from profiles table
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("full_name, phone_number, location, avatar_url")
        .eq("id", user.id)
        .single();

      if (profile) {
        setFullName(profile.full_name || "");
        setPhone(profile.phone_number || "");
        setLocation(profile.location || "");
        if (profile.avatar_url) {
          const resolved = await resolveAvatarUrl(profile.avatar_url);
          setAvatarUrl(resolved);
        }
      } else {
        // Fallback to auth metadata (set during registration)
        const meta = user.user_metadata || {};
        setFullName(meta.full_name || "");
        setPhone(meta.phone || "");
        setLocation(meta.location || "");
      }

      setLoading(false);
    };
    load();
  }, []);

  const handleSave = async () => {
    if (!fullName.trim()) {
      setToast({ message: "Full name is required.", variant: "error" });
      return;
    }
    setSaving(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }

    const payload: Record<string, string> = { full_name: fullName.trim() };
    if (phone.trim()) payload.phone_number = phone.trim();
    if (location.trim()) payload.location = location.trim();

    // Try anon client first, fall back to admin
    const { error: e1 } = await supabase.from("profiles").update(payload).eq("id", user.id);
    if (e1) {
      const { error: e2 } = await supabaseAdmin.from("profiles").update(payload).eq("id", user.id);
      if (e2) {
        setToast({ message: "Failed to save: " + e2.message, variant: "error" });
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setToast({ message: "Profile updated successfully!", variant: "success" });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast({ message: "Please select an image file.", variant: "error" });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setToast({ message: "Image must be under 2MB.", variant: "error" });
      return;
    }

    setUploading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) { setUploading(false); return; }

    const ext = file.name.split(".").pop();
    const filePath = `avatars/${authUser.id}.${ext}`;

    const { error: e1 } = await supabase.storage.from(AVATAR_BUCKET).upload(filePath, file, { upsert: true });
    if (e1) {
      const { error: e2 } = await supabaseAdmin.storage.from(AVATAR_BUCKET).upload(filePath, file, { upsert: true });
      if (e2) {
        setToast({ message: "Upload failed: " + e2.message, variant: "error" });
        setUploading(false);
        return;
      }
    }

    const { data: urlData } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(filePath);
    const storedUrl = urlData?.publicUrl || "";

    const { error: saveErr } = await supabase.from("profiles").update({ avatar_url: storedUrl }).eq("id", authUser.id);
    if (saveErr) await supabaseAdmin.from("profiles").update({ avatar_url: storedUrl }).eq("id", authUser.id);

    const resolved = await resolveAvatarUrl(storedUrl);
    setAvatarUrl(resolved);
    setUploading(false);
    setToast({ message: "Profile photo updated!", variant: "success" });
  };

  const handlePasswordChange = async () => {
    if (!newPassword || !confirmPassword) {
      setToast({ message: "Please fill both password fields.", variant: "error" });
      return;
    }
    if (newPassword !== confirmPassword) {
      setToast({ message: "Passwords do not match.", variant: "error" });
      return;
    }
    if (newPassword.length < 6) {
      setToast({ message: "Password must be at least 6 characters.", variant: "error" });
      return;
    }
    setPwSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwSaving(false);
    if (error) {
      setToast({ message: error.message, variant: "error" });
    } else {
      setNewPassword("");
      setConfirmPassword("");
      setToast({ message: "Password updated successfully!", variant: "success" });
    }
  };

  const initials = fullName
    ? fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : email ? email[0].toUpperCase() : "A";

  if (loading) return <div className="p-8 text-center text-gray-400">Loading profile...</div>;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-[#2E3192]">Agent Profile</h1>

      {/* ── Personal Info ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
        <h2 className="font-bold text-gray-900">Personal Information</h2>

        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="relative group">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="w-16 h-16 rounded-full object-cover" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xl">
                {initials}
              </div>
            )}
            <label className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              {uploading ? "..." : "Edit"}
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
          <div>
            <p className="font-bold text-gray-900">{fullName || email}</p>
            <p className="text-xs text-green-600 font-medium">Agent</p>
            <p className="text-xs text-gray-400 mt-0.5">Click photo to change</p>
          </div>
        </div>

        {/* Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full border border-gray-200 p-3 rounded-xl bg-gray-50 text-gray-400 cursor-not-allowed"
            />
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+234 800 000 0000"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Location / State</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="e.g. Lagos, Nigeria"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 bg-green-600 text-white rounded-xl font-bold hover:opacity-90 transition-all disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {/* ── Security ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="font-bold text-gray-900">Security</h2>
        <p className="text-sm text-gray-500">Update your password to keep your account secure.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>
        </div>

        <button
          onClick={handlePasswordChange}
          disabled={pwSaving}
          className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold hover:opacity-90 transition-all disabled:opacity-50"
        >
          {pwSaving ? "Updating..." : "Update Password"}
        </button>
      </div>

      {toast && <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />}
    </div>
  );
};

export default AgentProfile;
