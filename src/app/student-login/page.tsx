"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { FaArrowLeft, FaUserGraduate } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type StudentRow = {
  full_name: string;
  matric: string;
  dob: string;
  level: string;
  passport_url?: string | null;
  is_login_enabled: boolean;
  is_course_reg_enabled: boolean;
  faculties?: { name: string } | null;
  departments?: { name: string } | null;
};

function normalizeMatric(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export default function StudentLoginPage() {
  const router = useRouter();

  const [matric, setMatric] = useState("");
  const [dob, setDob] = useState(""); // YYYY-MM-DD
  const [error, setError] = useState<string>("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const m = normalizeMatric(matric);
    const d = dob.trim();

    if (!m) return setError("Please enter your Matric Number.");
    if (!d) return setError("Please select your Date of Birth.");

    const { data: student, error: studentError } = await supabase
      .from("students")
      .select(
        "full_name, matric, dob, level, passport_url, is_login_enabled, is_course_reg_enabled, faculties(name), departments(name)"
      )
      .ilike("matric", m)
      .maybeSingle<StudentRow>();

    if (studentError) {
      return setError("Unable to validate student profile. Please try again.");
    }

    if (!student) {
      return setError("Student profile not found. Please contact admin.");
    }

    // access check
    if (!student.is_login_enabled) {
      return setError("Login access denied by admin.");
    }

    // dob check
    if (String(student.dob) !== d) {
      return setError("Incorrect Date of Birth.");
    }

    // ✅ Save profile from admin (source of truth)
    localStorage.setItem(
      "studentProfile",
      JSON.stringify({
        fullName: student.full_name,
        matric: student.matric,
        dob: student.dob,
        faculty: student.faculties?.name ?? "",
        department: student.departments?.name ?? "",
        level: student.level,
        passportDataUrl: student.passport_url ?? null,
        isLoginEnabled: student.is_login_enabled,
        isCourseRegEnabled: student.is_course_reg_enabled,
      })
    );

    // Optional meta
    localStorage.setItem(
      "studentRegistrationMeta",
      JSON.stringify({ session: "2025/2026", semester: "2nd Semester" })
    );

    router.push("/student/dashboard");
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
              <FaUserGraduate className="text-xl" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-black">Student Login</h1>
              <p className="text-sm text-gray-600">Login with Matric Number and DOB</p>
            </div>
          </div>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-black mb-1.5">Matric Number</label>
            <input
              type="text"
              value={matric}
              onChange={(e) => setMatric(e.target.value)}
              placeholder="MIUSTD2022001"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-black placeholder:text-gray-400 outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">Date of Birth</label>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-black outline-none focus:border-black"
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
          Admin must create your profile before you can login.
        </p>
      </div>
    </main>
  );
}