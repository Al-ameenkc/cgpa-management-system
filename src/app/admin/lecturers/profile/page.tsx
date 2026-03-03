"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft, FaEye, FaEyeSlash } from "react-icons/fa";

type LecturerProfile = {
  name: string;
  username: string;
  faculty: string;
  department: string;
};

type LecturerAdminRecord = {
  id: string;
  name: string;
  username: string;
  password: string;
  faculty: string;
  department: string;
  createdAt: string;
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

const LECTURERS_KEY = "miu_lecturers_v1";

function makeLecturerId(username: string) {
  return `LECT_${username.trim().toUpperCase()}`;
}

export default function LecturerProfilePage() {
  const [profile, setProfile] = useState<LecturerProfile | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [status, setStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  useEffect(() => {
    const p = localStorage.getItem("lecturerProfile");
    if (p) {
      try {
        const parsed = JSON.parse(p) as LecturerProfile;
        setProfile(parsed);
        setUsername(parsed.username || "");
      } catch {
        setProfile(null);
      }
    }
  }, []);

  const canSave = useMemo(() => {
    const u = username.trim();
    const p = password.trim();
    if (!profile) return false;
    if (!u) return false;
    if (p.length > 0 && p.length < 4) return false;
    return true;
  }, [username, password, profile]);

  const saveChanges = () => {
    if (!profile) {
      setStatus({ type: "error", msg: "No lecturer profile found. Please login again." });
      return;
    }

    const newUsername = username.trim().toUpperCase();
    const newPassword = password.trim(); // optional: only update if provided

    if (!newUsername) {
      setStatus({ type: "error", msg: "Username cannot be empty." });
      return;
    }

    if (newPassword.length > 0 && newPassword.length < 4) {
      setStatus({ type: "error", msg: "Password must be at least 4 characters." });
      return;
    }

    // Update lecturerProfile (used by lecturer dashboard)
    const updatedProfile: LecturerProfile = {
      ...profile,
      username: newUsername,
    };

    localStorage.setItem("lecturerProfile", JSON.stringify(updatedProfile));
    setProfile(updatedProfile);

    // Update admin lecturers list if it exists
    const stored = localStorage.getItem(LECTURERS_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as LecturerAdminRecord[];
        if (Array.isArray(parsed)) {
          const updatedList = parsed.map((l) => {
            // Match lecturer by name+faculty+department (demo)
            const samePerson =
              l.name === profile.name &&
              l.faculty === profile.faculty &&
              l.department === profile.department;

            if (!samePerson) return l;

            const next: LecturerAdminRecord = {
              ...l,
              id: makeLecturerId(newUsername),
              username: newUsername,
              password: newPassword.length > 0 ? newPassword : l.password,
            };

            return next;
          });

          localStorage.setItem(LECTURERS_KEY, JSON.stringify(updatedList));
        }
      } catch {
        // ignore in demo
      }
    }

    setPassword("");
    setShowPassword(false);
    setStatus({ type: "success", msg: "Profile credentials updated successfully." });
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Lecturer Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Lecturer Profile
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                You can change only your username and password.
              </p>
            </div>

            <Link
              href="/lecturer/dashboard"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Profile Summary */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Profile Summary</h2>
          <p className="text-xs text-gray-600 mt-1">These fields are read-only.</p>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Full Name</p>
              <p className="text-sm font-semibold text-black mt-1">{profile?.name ?? "—"}</p>
            </div>
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Faculty</p>
              <p className="text-sm font-semibold text-black mt-1">{profile?.faculty ?? "—"}</p>
            </div>
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Department</p>
              <p className="text-sm font-semibold text-black mt-1">{profile?.department ?? "—"}</p>
            </div>
          </div>
        </div>

        {/* Credentials */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Login Credentials</h2>
          <p className="text-xs text-gray-600 mt-1">
            You can update your username and password. (Password is optional — leave empty to keep current password.)
          </p>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Username</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. LECT001"
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
              <p className="text-xs text-gray-500 mt-1">Saved in uppercase.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">
                New Password (optional)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full rounded-xl border border-gray-300 px-3 py-3 pr-10 text-black outline-none focus:border-black"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-black"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Minimum 4 characters if provided.</p>
            </div>
          </div>

          {status && (
            <div
              className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
                status.type === "success"
                  ? "border-green-200 bg-green-50 text-green-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {status.msg}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={saveChanges}
              disabled={!canSave}
              className={`${buttonClass} disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              Save Changes
            </button>

            <Link
              href="/lecturer/dashboard"
              className="px-4 py-2 rounded-lg border border-black bg-white text-black text-sm hover:bg-gray-100 active:bg-black active:text-white transition"
            >
              Cancel
            </Link>
          </div>
        </div>

        {/* Note */}
        <div className="border border-gray-300 rounded-xl p-4">
          <p className="text-sm text-gray-700">
            Note: This is frontend demo using localStorage. When we connect to the database,
            password will be stored securely (hashed) and updates will be server-validated.
          </p>
        </div>
      </div>
    </main>
  );
}