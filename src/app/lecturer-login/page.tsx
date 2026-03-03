"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { FaArrowLeft, FaChalkboardTeacher } from "react-icons/fa";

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

export default function LecturerLoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const u = username.trim().toUpperCase();
    const p = password;

    if (!u) return setError("Please enter your username.");
    if (!p) return setError("Please enter your password.");

    const raw = localStorage.getItem(LECTURERS_KEY);
    if (!raw) {
      setError("No lecturers found. Please contact admin.");
      return;
    }

    let lecturers: Lecturer[] = [];
    try {
      lecturers = JSON.parse(raw) as Lecturer[];
      if (!Array.isArray(lecturers)) lecturers = [];
    } catch {
      setError("Lecturer database is corrupted (demo storage).");
      return;
    }

    const lec = lecturers.find((l) => l.username.toUpperCase() === u);
    if (!lec) {
      setError("Lecturer not found. Please contact admin.");
      return;
    }

    if (lec.password !== p) {
      setError("Incorrect password.");
      return;
    }

    // Save lecturer session/profile
    localStorage.setItem(
      "lecturerProfile",
      JSON.stringify({
        name: lec.name,
        username: lec.username.toUpperCase(),
        faculty: lec.faculty,
        department: lec.department,
      })
    );

    setError("");
    router.push("/lecturer/dashboard");
  };

  return (
    <main className="min-h-screen bg-white flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white border border-black rounded-2xl shadow-xl p-6 md:p-8">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-black mb-4"
          >
            <FaArrowLeft className="text-xs" />
            Back
          </Link>

          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-lg bg-black text-white flex items-center justify-center">
              <FaChalkboardTeacher className="text-xl" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-black">Lecturer Login</h1>
              <p className="text-sm text-gray-600">Login with username and password</p>
            </div>
          </div>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-black mb-1.5">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. LECT001"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-black placeholder:text-gray-400 outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-black placeholder:text-gray-400 outline-none focus:border-black"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 border border-red-200 bg-red-50 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-black text-white py-2.5 font-medium border border-black hover:bg-gray-800 active:bg-white active:text-black transition"
          >
            Login
          </button>
        </form>

        <p className="mt-4 text-xs text-gray-500 text-center">
          Admin creates lecturer accounts in <span className="font-semibold text-black">/admin/lecturers</span>
        </p>
      </div>
    </main>
  );
}