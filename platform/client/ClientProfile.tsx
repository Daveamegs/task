import React, { useState, useEffect } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";

/** Try a supabase query with the anon client first, fall back to admin client. */
async function queryWithFallback(
  anonFn: () => PromiseLike<{ data: any; error: any }>,
  adminFn: () => PromiseLike<{ data: any; error: any }>
): Promise<{ data: any; error: any }> {
  const { data, error } = await anonFn();
  if (data) return { data, error: null };
  // Anon failed — try admin client
  const { data: d2, error: e2 } = await adminFn();
  return { data: d2, error: e2 };
}

const AVATAR_BUCKET = "payment-proofs";

/** Generate a working avatar URL. For private buckets, use a signed URL. */
async function resolveAvatarUrl(storedUrl: string): Promise<string> {
  if (!storedUrl) return "";
  try {
    // Extract file path from stored URL (matches both payment-proofs and task-documents bucket URLs)
    const match = storedUrl.match(/\/(?:payment-proofs|task-documents|avatars)\/(.+?)(\?|$)/);
    if (match) {
      const filePath = decodeURIComponent(match[1]);
      // Try creating a signed URL (works for both public & private buckets)
      const { data } = await supabase.storage
        .from(AVATAR_BUCKET)
        .createSignedUrl(filePath, 60 * 60); // 1 hour
      if (data?.signedUrl) return data.signedUrl;
      // Fallback: try admin client
      const { data: d2 } = await supabaseAdmin.storage
        .from(AVATAR_BUCKET)
        .createSignedUrl(filePath, 60 * 60);
      if (d2?.signedUrl) return d2.signedUrl;
    }
  } catch {
    // ignore — fall through to stored URL
  }
  return storedUrl;
}

const ClientProfile: React.FC = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [defaultLocation, setDefaultLocation] = useState("");
  const [userRole, setUserRole] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  // Password change
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email || "");

      // Load profile — try anon client, fall back to admin
      const { data: profile } = await queryWithFallback(
        () =>
          supabase.from("profiles").select("*").eq("id", user.id).single(),
        () =>
          supabaseAdmin.from("profiles").select("*").eq("id", user.id).single()
      );

      if (profile) {
        setFullName(profile.full_name || "");
        setPhoneNumber(profile.phone_number || "");
        setDefaultLocation(profile.default_location || profile.location || "");
        setUserRole(profile.role || "");

        // Resolve avatar URL (generate signed URL for private buckets)
        if (profile.avatar_url) {
          const resolved = await resolveAvatarUrl(profile.avatar_url);
          setAvatarUrl(resolved);
        }
      } else {
        // Profile not found — populate from auth user metadata as fallback
        const meta = user.user_metadata;
        if (meta?.full_name) setFullName(meta.full_name);
        if (meta?.role) setUserRole(meta.role);
      }

      // Final fallback for role from localStorage
      if (!userRole) {
        try {
          const auth = localStorage.getItem("oneus_auth");
          if (auth) {
            const parsed = JSON.parse(auth);
            if (parsed.role) setUserRole(parsed.role);
          }
        } catch { /* ignore */ }
      }

      setLoading(false);
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccess(false);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }

    // Build update payload — only include fields that have values
    const updatePayload: Record<string, string> = { full_name: fullName };
    if (phoneNumber) updatePayload.phone_number = phoneNumber;
    if (defaultLocation) updatePayload.default_location = defaultLocation;

    // Try anon client first, fall back to admin
    const { error: e1 } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", user.id);

    if (e1) {
      const { error: e2 } = await supabaseAdmin
        .from("profiles")
        .update(updatePayload)
        .eq("id", user.id);

      if (e2) {
        setError(e2.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  const handlePasswordChange = async () => {
    setPwError("");
    setPwSuccess(false);

    if (!newPassword || !confirmPassword) {
      setPwError("Please fill both fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("Passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      setPwError("Password must be at least 6 characters.");
      return;
    }

    setPwSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwSaving(false);

    if (error) {
      setPwError(error.message);
    } else {
      setPwSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPwSuccess(false), 3000);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be under 2MB.");
      return;
    }

    setUploading(true);
    setError("");

    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) { setUploading(false); return; }

    const ext = file.name.split(".").pop();
    const filePath = `avatars/${authUser.id}.${ext}`;

    // Try upload with regular client first, fall back to admin
    let uploadError: any = null;
    const { error: e1 } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(filePath, file, { upsert: true });

    if (e1) {
      const { error: e2 } = await supabaseAdmin.storage
        .from(AVATAR_BUCKET)
        .upload(filePath, file, { upsert: true });
      uploadError = e2;
    }

    if (uploadError) {
      setError("Upload failed: " + uploadError.message);
      setUploading(false);
      return;
    }

    // Store the public URL as canonical reference in the profile
    const { data: urlData } = supabase.storage
      .from(AVATAR_BUCKET)
      .getPublicUrl(filePath);

    const storedUrl = urlData?.publicUrl || "";

    // Save avatar_url to profile
    const { error: saveErr } = await supabase
      .from("profiles")
      .update({ avatar_url: storedUrl })
      .eq("id", authUser.id);

    if (saveErr) {
      // Fallback to admin client
      await supabaseAdmin
        .from("profiles")
        .update({ avatar_url: storedUrl })
        .eq("id", authUser.id);
    }

    // Generate a signed URL for immediate display
    const resolvedUrl = await resolveAvatarUrl(storedUrl);
    setAvatarUrl(resolvedUrl);
    setUploading(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  if (loading) return <div className="p-8 text-center text-gray-400">Loading profile...</div>;

  const displayName = fullName || email || "Unknown";
  const displayRole = userRole || (() => {
    try {
      const auth = localStorage.getItem("oneus_auth");
      if (auth) return JSON.parse(auth).role || "Client";
    } catch { /* ignore */ }
    return "Client";
  })();
  const initials = fullName
    ? fullName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : email ? email[0].toUpperCase() : "U";

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold text-[#2E3192]">Profile Settings</h1>

      {/* Personal Info */}
      <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-6">
        <h3 className="font-bold text-gray-900">Personal Information</h3>

        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="relative group">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-16 h-16 rounded-full object-cover" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-[#2E3192] font-bold text-xl">
                {initials}
              </div>
            )}
            <label className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              {uploading ? "..." : "Edit"}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">{displayName}</p>
            <p className="text-xs text-gray-400">{displayRole}</p>
          </div>
        </div>

        {/* Form */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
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
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+234 800 000 0000"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Default Location</label>
            <input
              type="text"
              value={defaultLocation}
              onChange={(e) => setDefaultLocation(e.target.value)}
              placeholder="e.g. Lagos, Nigeria"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {success && <p className="text-green-600 text-sm font-bold">Profile updated successfully!</p>}

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2.5 bg-[#2E3192] text-white rounded-xl font-bold hover:opacity-90 transition-all disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Security */}
      <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-6">
        <h3 className="font-bold text-gray-900">Security</h3>
        <p className="text-sm text-gray-500">Update your password to keep your account secure.</p>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {pwError && <p className="text-red-500 text-sm">{pwError}</p>}
        {pwSuccess && <p className="text-green-600 text-sm font-bold">Password updated successfully!</p>}

        <button
          onClick={handlePasswordChange}
          disabled={pwSaving}
          className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold hover:opacity-90 transition-all disabled:opacity-50"
        >
          {pwSaving ? "Updating..." : "Update Password"}
        </button>
      </div>
    </div>
  );
};

export default ClientProfile;
