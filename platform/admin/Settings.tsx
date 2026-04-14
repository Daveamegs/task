import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import Toast from "../components/Toast";

const SETTINGS_KEYS = [
  "platform_name",
  "support_email",
  "currency",
  "timezone",
  "notif_new_user",
  "notif_payment",
  "notif_error",
];

const Settings: React.FC = () => {
  const [platformName, setPlatformName] = useState("OneUs Global Services");
  const [supportEmail, setSupportEmail] = useState("support@oneusglobal.com");
  const [currency, setCurrency] = useState("NGN");
  const [timezone, setTimezone] = useState("Africa/Lagos");

  const [notifNewUser, setNotifNewUser] = useState(true);
  const [notifPayment, setNotifPayment] = useState(true);
  const [notifError, setNotifError] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(true);

  // Change Password modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  // Load settings from DB on mount
  useEffect(() => {
    const loadSettings = async () => {
      setLoadingSettings(true);
      const { data } = await supabase
        .from("system_settings")
        .select("key, value")
        .in("key", SETTINGS_KEYS);

      if (data && data.length > 0) {
        const map: Record<string, string> = {};
        data.forEach((row: any) => {
          map[row.key] = row.value;
        });

        if (map.platform_name) setPlatformName(map.platform_name);
        if (map.support_email) setSupportEmail(map.support_email);
        if (map.currency) setCurrency(map.currency);
        if (map.timezone) setTimezone(map.timezone);
        if (map.notif_new_user !== undefined)
          setNotifNewUser(map.notif_new_user === "true");
        if (map.notif_payment !== undefined)
          setNotifPayment(map.notif_payment === "true");
        if (map.notif_error !== undefined)
          setNotifError(map.notif_error === "true");
      }
      setLoadingSettings(false);
    };

    loadSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);

    const rows = [
      { key: "platform_name", value: platformName, updated_at: new Date().toISOString() },
      { key: "support_email", value: supportEmail, updated_at: new Date().toISOString() },
      { key: "currency", value: currency, updated_at: new Date().toISOString() },
      { key: "timezone", value: timezone, updated_at: new Date().toISOString() },
      { key: "notif_new_user", value: String(notifNewUser), updated_at: new Date().toISOString() },
      { key: "notif_payment", value: String(notifPayment), updated_at: new Date().toISOString() },
      { key: "notif_error", value: String(notifError), updated_at: new Date().toISOString() },
    ];

    const { error } = await supabase
      .from("system_settings")
      .upsert(rows, { onConflict: "key" });

    if (error) {
      setToast({ message: "Failed to save settings: " + error.message, variant: "error" });
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }

    setSaving(false);
  };

  const handleChangePassword = async () => {
    setPasswordError("");

    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setPasswordSaving(true);

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      setPasswordError(error.message);
    } else {
      setPasswordSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess(false);
      }, 1500);
    }

    setPasswordSaving(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          System Settings
        </h1>
        {saved && (
          <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-xs font-bold">
            Settings saved!
          </span>
        )}
      </div>

      {loadingSettings ? (
        <div className="flex items-center justify-center py-20">
          <p className="text-gray-400">Loading settings...</p>
        </div>
      ) : (
        <>
          {/* Quick Links */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a
              href="/app/service-types"
              className="bg-white p-5 rounded-2xl border border-gray-100 hover:shadow-md transition-shadow flex items-center gap-4"
            >
              <div
                className="p-3 bg-blue-50 rounded-xl"
                style={{ color: "#2E3192" }}
              >
                <span className="text-xl">&#9881;</span>
              </div>
              <div>
                <p className="font-bold text-gray-900">Service Types</p>
                <p className="text-xs text-gray-400">
                  Manage available service categories
                </p>
              </div>
            </a>
            <a
              href="/app/target-states"
              className="bg-white p-5 rounded-2xl border border-gray-100 hover:shadow-md transition-shadow flex items-center gap-4"
            >
              <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                <span className="text-xl">&#127758;</span>
              </div>
              <div>
                <p className="font-bold text-gray-900">Target States</p>
                <p className="text-xs text-gray-400">
                  Manage geographic coverage
                </p>
              </div>
            </a>
          </div>

          {/* General Config */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h3 className="font-bold mb-6" style={{ color: "#2E3192" }}>
              General Configuration
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Platform Name
                </label>
                <input
                  type="text"
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Support Email
                </label>
                <input
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Default Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                >
                  <option value="NGN">NGN - Nigerian Naira</option>
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                >
                  <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">
                    America/New_York (EST)
                  </option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h3 className="font-bold mb-6" style={{ color: "#2E3192" }}>
              Notification Preferences
            </h3>
            <div className="space-y-4">
              {[
                {
                  label: "New User Alerts",
                  desc: "Get notified when a new user registers",
                  value: notifNewUser,
                  toggle: () => setNotifNewUser(!notifNewUser),
                },
                {
                  label: "Payment Confirmations",
                  desc: "Alert on payment verification needed",
                  value: notifPayment,
                  toggle: () => setNotifPayment(!notifPayment),
                },
                {
                  label: "System Errors",
                  desc: "Critical system error notifications",
                  value: notifError,
                  toggle: () => setNotifError(!notifError),
                },
              ].map((item, i) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-between py-2 ${
                    i > 0 ? "border-t border-gray-50" : ""
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {item.label}
                    </p>
                    <p className="text-xs text-gray-400">{item.desc}</p>
                  </div>
                  <button
                    onClick={item.toggle}
                    className={`w-11 h-6 rounded-full transition-colors relative ${
                      item.value ? "bg-green-500" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        item.value ? "left-[22px]" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Security */}
          <div className="bg-white rounded-2xl border border-red-100 p-6">
            <h3 className="font-bold text-red-600 mb-6">Security Zone</h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Change Admin Password
                </p>
                <p className="text-xs text-gray-400">
                  Update your admin account credentials
                </p>
              </div>
              <button
                onClick={() => {
                  setNewPassword("");
                  setConfirmPassword("");
                  setPasswordError("");
                  setPasswordSuccess(false);
                  setShowPasswordModal(true);
                }}
                className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100"
              >
                Change Password
              </button>
            </div>
          </div>

          {/* Save */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-8 py-3 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between">
              <h2
                className="text-lg font-bold"
                style={{ color: "#2E3192" }}
              >
                Change Password
              </h2>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                &#10005;
              </button>
            </div>

            <div className="p-6 space-y-4">
              {passwordSuccess ? (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                  <p className="text-green-700 font-bold">
                    Password updated successfully!
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                      placeholder="Enter new password"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                      placeholder="Confirm new password"
                    />
                  </div>

                  {passwordError && (
                    <p className="text-xs text-red-600 font-bold">
                      {passwordError}
                    </p>
                  )}

                  <button
                    onClick={handleChangePassword}
                    disabled={passwordSaving}
                    className="w-full px-4 py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 disabled:opacity-50"
                  >
                    {passwordSaving ? "Updating..." : "Update Password"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};

export default Settings;
