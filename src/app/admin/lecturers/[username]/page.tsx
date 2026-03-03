"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft, FaEye, FaEyeSlash, FaTrash } from "react-icons/fa";

type Lecturer = {
  id: string;
  name: string;
  username: string;
  password: string;
  faculty: string;
  department: string;
  createdAt: string;
};

const LECTURERS_KEY = "miu_lecturers_v1";

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

function makeLecturerId(username: string) {
  return `LECT_${username.trim().toUpperCase()}`;
}

export default function AdminLecturerProfilePage() {
  const params = useParams();
  const router = useRouter();
  const usernameParam = String(params.username ?? "").toUpperCase();

  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [lecturer, setLecturer] = useState<Lecturer | null>(null);

  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const l = localStorage.getItem(LECTURERS_KEY);
    if (l) {
      try {
        const parsed = JSON.parse(l) as Lecturer[];
        if (Array.isArray(parsed)) {
          setLecturers(parsed);
          const found = parsed.find((x) => x.username.toUpperCase() === usernameParam) ?? null;
          setLecturer(found);

          if (found) {
            setEditUsername(found.username);
            setEditPassword(found.password);
          }
        }
      } catch {}
    }
  }, [usernameParam]);

  const canSave = useMemo(() => {
    const u = editUsername.trim();
    const p = editPassword.trim();
    if (!lecturer) return false;
    if (!u) return false;
    if (p.length < 4) return false;
    return true;
  }, [editUsername, editPassword, lecturer]);

  const save = () => {
    if (!lecturer) return;

    const newU = editUsername.trim().toUpperCase();
    const newP = editPassword.trim();

    if (!newU) return alert("Username cannot be empty.");
    if (newP.length < 4) return alert("Password must be at least 4 characters.");

    const usernameTaken = lecturers.some(
      (l) => l.username.toUpperCase() === newU && l.id !== lecturer.id
    );
    if (usernameTaken) return alert("Another lecturer already uses this username.");

    const updated = lecturers.map((l) => {
      if (l.id !== lecturer.id) return l;
      return {
        ...l,
        id: makeLecturerId(newU),
        username: newU,
        password: newP,
      };
    });

    localStorage.setItem(LECTURERS_KEY, JSON.stringify(updated));
    alert("Lecturer credentials updated.");
    router.push(`/admin/lecturers/${encodeURIComponent(newU)}`);
  };

  const deleteLecturer = () => {
    if (!lecturer) return;

    const ok = confirm(`Delete lecturer "${lecturer.name}" (${lecturer.username})?`);
    if (!ok) return;

    const updated = lecturers.filter((l) => l.id !== lecturer.id);
    localStorage.setItem(LECTURERS_KEY, JSON.stringify(updated));
    alert("Lecturer deleted.");
    router.push("/admin/lecturers");
  };

  if (!lecturer) {
    return (
      <main className="min-h-screen bg-white p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
            <p className="text-sm text-gray-300">Admin Portal</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Lecturer Profile</h1>
            <p className="text-sm text-gray-200 mt-2">
              Lecturer not found for username: <span className="font-semibold">{usernameParam}</span>
            </p>

            <div className="mt-4">
              <Link
                href="/admin/lecturers"
                className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
              >
                <FaArrowLeft className="text-xs" />
                Back to Lecturers
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Lecturer Profile
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                Admin can edit only username and password.
              </p>
            </div>

            <Link
              href="/admin/lecturers"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Lecturers
            </Link>
          </div>
        </div>

        {/* Profile Summary */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Profile Summary</h2>
          <p className="text-xs text-gray-600 mt-1">Read-only information</p>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Full Name</p>
              <p className="text-sm font-semibold text-black mt-1">{lecturer.name}</p>
            </div>

            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Faculty</p>
              <p className="text-sm font-semibold text-black mt-1">{lecturer.faculty}</p>
            </div>

            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Department</p>
              <p className="text-sm font-semibold text-black mt-1">{lecturer.department}</p>
            </div>

            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Created</p>
              <p className="text-sm font-semibold text-black mt-1">
                {new Date(lecturer.createdAt).toLocaleDateString("en-GB")}
              </p>
            </div>
          </div>
        </div>

        {/* Edit Credentials */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Edit Credentials</h2>
          <p className="text-xs text-gray-600 mt-1">Only username and password can be changed.</p>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Username</label>
              <input
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
              <p className="text-xs text-gray-500 mt-1">Saved in uppercase.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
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
              <p className="text-xs text-gray-500 mt-1">Minimum 4 characters.</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={save}
              disabled={!canSave}
              className={`${buttonClass} disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              Save Changes
            </button>

            <button
              type="button"
              onClick={deleteLecturer}
              className="px-4 py-2 rounded-lg border border-black bg-black text-white text-sm hover:bg-gray-800 active:bg-white active:text-black transition"
            >
              <span className="inline-flex items-center gap-2">
                <FaTrash className="text-xs" />
                Delete Lecturer
              </span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}