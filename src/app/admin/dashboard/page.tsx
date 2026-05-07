"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FaBookOpen,
  FaChalkboardTeacher,
  FaUserGraduate,
  FaSitemap,
  FaTasks,
  FaUserShield,
  FaBell,
} from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type AdminSession = {
  username?: string;
  name: string;
  role: string;
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

export default function AdminDashboardPage() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [stats, setStats] = useState({
    students: 0,
    lecturers: 0,
    courses: 0,
    departments: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");
  const [pendingRequests, setPendingRequests] = useState(0);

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

  useEffect(() => {
    let active = true;

    const loadStats = async () => {
      setLoadingStats(true);
      setStatsError("");

      const [studentsRes, lecturersRes, coursesRes, departmentsRes] = await Promise.all([
        supabase.from("students").select("*", { count: "exact", head: true }),
        supabase.from("lecturers").select("*", { count: "exact", head: true }),
        supabase.from("courses").select("*", { count: "exact", head: true }),
        supabase.from("departments").select("*", { count: "exact", head: true }),
      ]);
      const pendingRes = await supabase
        .from("result_edit_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");

      const errors = [
        studentsRes.error,
        lecturersRes.error,
        coursesRes.error,
        departmentsRes.error,
      ].filter(Boolean);

      if (!active) return;

      if (errors.length > 0) {
        setStatsError("Unable to load dashboard stats from Supabase.");
        setLoadingStats(false);
        return;
      }

      setStats({
        students: studentsRes.count ?? 0,
        lecturers: lecturersRes.count ?? 0,
        courses: coursesRes.count ?? 0,
        departments: departmentsRes.count ?? 0,
      });
      setPendingRequests(pendingRes.count ?? 0);
      setLoadingStats(false);
    };

    loadStats();
    const interval = window.setInterval(loadStats, 15000);

    return () => {
      active = false;
      window.clearInterval(interval);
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
            <Link
              href="/admin/notifications"
              className="relative inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
            >
              <FaBell className="text-xs" />
              Notifications
              {pendingRequests > 0 && (
                <span className="absolute -top-2 -right-2 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center">
                  {pendingRequests}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Stats */}
        {statsError && (
          <div className="border border-red-200 bg-red-50 rounded-xl p-3 text-sm text-red-700">
            {statsError}
          </div>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Students</p>
            <p className="text-xl font-bold text-black mt-1">
              {loadingStats ? "..." : stats.students}
            </p>
          </div>
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Lecturers</p>
            <p className="text-xl font-bold text-black mt-1">
              {loadingStats ? "..." : stats.lecturers}
            </p>
          </div>
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Courses</p>
            <p className="text-xl font-bold text-black mt-1">
              {loadingStats ? "..." : stats.courses}
            </p>
          </div>
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Departments</p>
            <p className="text-xl font-bold text-black mt-1">
              {loadingStats ? "..." : stats.departments}
            </p>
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
                <p className="text-xs text-gray-600">Roles and system controls</p>
              </div>
            </div>
            <Link href="/admin/settings" className={`${buttonClass} inline-block mt-4`}>
              Open
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}