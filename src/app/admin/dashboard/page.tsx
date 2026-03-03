"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  FaBookOpen,
  FaChalkboardTeacher,
  FaUserGraduate,
  FaSitemap,
  FaTasks,
  FaUserShield,
} from "react-icons/fa";

type AdminSession = {
  username: string;
  name: string;
  role: string;
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

export default function AdminDashboardPage() {
  const [session, setSession] = useState<AdminSession | null>(null);

  useEffect(() => {
    const s = localStorage.getItem("adminSession");
    if (s) {
      try {
        setSession(JSON.parse(s));
      } catch {
        setSession(null);
      }
    }
  }, []);

  const stats = useMemo(() => {
    // demo numbers for now
    return {
      students: 1200,
      lecturers: 75,
      courses: 420,
      departments: 12,
    };
  }, []);

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Dashboard
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                Manage faculties, departments, courses, lecturers, students and results.
              </p>
              <p className="text-xs text-gray-300 mt-2">
                Signed in as: {session?.name ?? "Admin"} • {session?.role ?? "—"}
              </p>
            </div>

            <Link
              href="/admin/login"
              className="border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
              onClick={() => localStorage.removeItem("adminSession")}
            >
              Logout
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Students</p>
            <p className="text-xl font-bold text-black mt-1">{stats.students}</p>
          </div>
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Lecturers</p>
            <p className="text-xl font-bold text-black mt-1">{stats.lecturers}</p>
          </div>
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Courses</p>
            <p className="text-xl font-bold text-black mt-1">{stats.courses}</p>
          </div>
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Departments</p>
            <p className="text-xl font-bold text-black mt-1">{stats.departments}</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black mb-3">Quick Actions</h2>

          <div className="flex flex-wrap gap-3">
            <Link href="/admin/structure" className={buttonClass}>
              Faculties & Departments
            </Link>
            <Link href="/admin/courses" className={buttonClass}>
              Manage Courses
            </Link>
            <Link href="/admin/lecturers" className={buttonClass}>
              Manage Lecturers
            </Link>
            <Link href="/admin/students" className={buttonClass}>
              Manage Students
            </Link>
            <Link href="/admin/assignments" className={buttonClass}>
              Course Assignments
            </Link>
          </div>

          <p className="text-xs text-gray-600 mt-3">
            We’ll build each of these pages step-by-step next.
          </p>
        </div>

        {/* Modules */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div className="border border-gray-300 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-black text-white rounded-lg flex items-center justify-center">
                <FaSitemap />
              </div>
              <div>
                <p className="font-semibold text-black">University Structure</p>
                <p className="text-xs text-gray-600">Faculties and Departments</p>
              </div>
            </div>
            <Link href="/admin/structure" className={`${buttonClass} inline-block mt-4`}>
              Open
            </Link>
          </div>

          <div className="border border-gray-300 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-black text-white rounded-lg flex items-center justify-center">
                <FaBookOpen />
              </div>
              <div>
                <p className="font-semibold text-black">Courses</p>
                <p className="text-xs text-gray-600">Create, edit and assign courses</p>
              </div>
            </div>
            <Link href="/admin/courses" className={`${buttonClass} inline-block mt-4`}>
              Open
            </Link>
          </div>

          <div className="border border-gray-300 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-black text-white rounded-lg flex items-center justify-center">
                <FaChalkboardTeacher />
              </div>
              <div>
                <p className="font-semibold text-black">Lecturers</p>
                <p className="text-xs text-gray-600">Register lecturers and credentials</p>
              </div>
            </div>
            <Link href="/admin/lecturers" className={`${buttonClass} inline-block mt-4`}>
              Open
            </Link>
          </div>

          <div className="border border-gray-300 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-black text-white rounded-lg flex items-center justify-center">
                <FaUserGraduate />
              </div>
              <div>
                <p className="font-semibold text-black">Students</p>
                <p className="text-xs text-gray-600">Add students and profile details</p>
              </div>
            </div>
            <Link href="/admin/students" className={`${buttonClass} inline-block mt-4`}>
              Open
            </Link>
          </div>

          <div className="border border-gray-300 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-black text-white rounded-lg flex items-center justify-center">
                <FaTasks />
              </div>
              <div>
                <p className="font-semibold text-black">Assignments</p>
                <p className="text-xs text-gray-600">Assign courses to groups & lecturers</p>
              </div>
            </div>
            <Link href="/admin/assignments" className={`${buttonClass} inline-block mt-4`}>
              Open
            </Link>
          </div>

          <div className="border border-gray-300 rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-black text-white rounded-lg flex items-center justify-center">
                <FaUserShield />
              </div>
              <div>
                <p className="font-semibold text-black">Admin Settings</p>
                <p className="text-xs text-gray-600">Roles and system controls (later)</p>
              </div>
            </div>
            <button
              type="button"
              className={`${buttonClass} inline-block mt-4`}
              onClick={() => alert("We’ll build this later.")}
            >
              Open
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}