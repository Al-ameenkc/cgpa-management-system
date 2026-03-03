"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type LecturerProfile = {
  name: string;
  username: string;
  department: string;
  faculty: string;
};

type Course = {
  id: string;
  code: string;
  title: string;
  unit: number;
  faculty: string;
  department: string;
  level: string;
  semester: string;
};

type LecturerAssignment = {
  id: string;
  lecturerUsername: string;
  lecturerName: string;
  courseIds: string[];
  session: string;
  semester: string;
  createdAt: string;
};

const COURSES_KEY = "miu_courses_v1";
const LECTURER_ASSIGN_KEY = "miu_lecturer_assignments_v1";

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

export default function LecturerDashboardPage() {
  const [profile, setProfile] = useState<LecturerProfile | null>(null);

  const [session] = useState("2025/2026");
  const [semester] = useState("2nd Semester");

  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<LecturerAssignment[]>([]);

  useEffect(() => {
    const p = localStorage.getItem("lecturerProfile");
    if (p) {
      try {
        setProfile(JSON.parse(p));
      } catch {
        setProfile(null);
      }
    }

    const c = localStorage.getItem(COURSES_KEY);
    if (c) {
      try {
        const parsed = JSON.parse(c) as Course[];
        setAllCourses(Array.isArray(parsed) ? parsed : []);
      } catch {
        setAllCourses([]);
      }
    }

    const a = localStorage.getItem(LECTURER_ASSIGN_KEY);
    if (a) {
      try {
        const parsed = JSON.parse(a) as LecturerAssignment[];
        setAssignments(Array.isArray(parsed) ? parsed : []);
      } catch {
        setAssignments([]);
      }
    }
  }, []);

  const assignedCourseIds = useMemo(() => {
    if (!profile?.username) return [];
    const match = assignments.find(
      (x) =>
        x.lecturerUsername.toUpperCase() === profile.username.toUpperCase() &&
        x.session === session &&
        x.semester === semester
    );
    return match?.courseIds ?? [];
  }, [assignments, profile, session, semester]);

  const assignedCourses = useMemo(() => {
    const map = new Map(allCourses.map((c) => [c.id, c]));
    const resolved = assignedCourseIds.map((id) => map.get(id)).filter(Boolean) as Course[];
    return resolved.sort((a, b) => a.code.localeCompare(b.code));
  }, [allCourses, assignedCourseIds]);

  const totalAssigned = assignedCourses.length;

  const pendingUploads = useMemo(() => {
    // demo: assume all pending
    return totalAssigned;
  }, [totalAssigned]);

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Lecturer Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                {profile?.name ?? "Lecturer Dashboard"}
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                {profile ? `${profile.faculty} • ${profile.department} • ${profile.username}` : "—"}
              </p>
              <p className="text-xs text-gray-300 mt-2">
                {session} • {semester}
              </p>
            </div>

            <Link
              href="/lecturer-login"
              className="border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
              onClick={() => localStorage.removeItem("lecturerProfile")}
            >
              Logout
            </Link>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Assigned Courses</p>
            <p className="text-lg font-semibold text-black mt-1">{totalAssigned}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Pending Uploads</p>
            <p className="text-lg font-semibold text-black mt-1">{pendingUploads}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Current Session</p>
            <p className="text-lg font-semibold text-black mt-1">{session}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Semester</p>
            <p className="text-lg font-semibold text-black mt-1">{semester}</p>
          </div>
        </div>

        {/* Quick actions */}
        <div className="border border-gray-300 rounded-xl p-4">
          <h2 className="text-lg font-semibold text-black mb-3">Quick Actions</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/lecturer/students" className={buttonClass}>
              Students Record
            </Link>

            <Link href="/lecturer/dashboard" className={buttonClass}>
              Refresh
            </Link>

            <Link href="/" className={buttonClass}>
              Main Login
            </Link>
          </div>
        </div>

        {/* Assigned courses table */}
        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Assigned Courses</h2>
            <p className="text-xs text-gray-300 mt-1">
              Courses come from Admin → Assignments
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">S/N</th>
                  <th className="px-4 py-3 font-semibold">Course Code</th>
                  <th className="px-4 py-3 font-semibold">Course Title</th>
                  <th className="px-4 py-3 font-semibold text-center">Unit</th>
                  <th className="px-4 py-3 font-semibold">Dept</th>
                  <th className="px-4 py-3 font-semibold text-center">Level</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {assignedCourses.map((c, idx) => (
                  <tr key={c.id} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm text-gray-900">{idx + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{c.code}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{c.title}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{c.unit}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{c.department}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{c.level}</td>
                    <td className="px-4 py-3 text-sm text-right">
                      <Link href={`/lecturer/courses/${c.code}`} className={buttonClass}>
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}

                {assignedCourses.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td className="px-4 py-10 text-sm text-gray-600 text-center" colSpan={7}>
                      No courses assigned to you yet for {session} • {semester}. Ask admin to assign courses.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}