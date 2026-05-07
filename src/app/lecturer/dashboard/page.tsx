"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type LecturerProfile = {
  id: string;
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

type LecturerDbRow = {
  id: string;
  full_name: string;
  username: string;
  faculties: { name: string }[] | { name: string } | null;
  departments: { name: string }[] | { name: string } | null;
};

type CourseDbRow = {
  id: string;
  code: string;
  title: string;
  unit: number;
  level: string;
  semester: string;
  faculties: { name: string }[] | { name: string } | null;
  departments: { name: string }[] | { name: string } | null;
};

type SubmittedResultItem = {
  id: string;
  courseCode: string;
  courseTitle: string;
  updatedAt: string;
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

function firstRelation<T>(value: T[] | T | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default function LecturerDashboardPage() {
  const [profile, setProfile] = useState<LecturerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [session, setSession] = useState("2025/2026");
  const [semester, setSemester] = useState("2nd Semester");

  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);
  const [submittedResults, setSubmittedResults] = useState<SubmittedResultItem[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      const pRaw = localStorage.getItem("lecturerProfile");
      if (!pRaw) {
        setLoading(false);
        return;
      }
      let parsedProfile: { username?: string } | null = null;
      try {
        parsedProfile = JSON.parse(pRaw) as { username?: string };
      } catch {
        setLoading(false);
        return;
      }

      const { data: lecturerRow } = await supabase
        .from("lecturers")
        .select("id, full_name, username, faculties(name), departments(name)")
        .ilike("username", parsedProfile?.username ?? "")
        .maybeSingle<LecturerDbRow>();

      if (!lecturerRow) {
        setError("Unable to load lecturer profile.");
        setLoading(false);
        return;
      }

      const lecturerProfile: LecturerProfile = {
        id: lecturerRow.id,
        name: lecturerRow.full_name,
        username: lecturerRow.username,
        faculty: firstRelation(lecturerRow.faculties)?.name ?? "",
        department: firstRelation(lecturerRow.departments)?.name ?? "",
      };
      setProfile(lecturerProfile);
      localStorage.setItem("lecturerProfile", JSON.stringify(lecturerProfile));

      let resolvedSessionId = "";
      let resolvedSessionName = "2025/2026";
      let resolvedSemester = "2nd Semester";
      const validSemesters = ["1st Semester", "2nd Semester", "Summer"];

      const { data: settingsRow } = await supabase
        .from("system_settings")
        .select("current_session_id, current_semester")
        .eq("id", 1)
        .maybeSingle();
      if (settingsRow?.current_semester && validSemesters.includes(settingsRow.current_semester)) {
        resolvedSemester = settingsRow.current_semester;
      }
      if (settingsRow?.current_session_id) {
        const { data: currentSession } = await supabase
          .from("academic_sessions")
          .select("id, name")
          .eq("id", settingsRow.current_session_id)
          .maybeSingle();
        if (currentSession) {
          resolvedSessionId = currentSession.id;
          resolvedSessionName = currentSession.name;
        }
      }

      setSession(resolvedSessionName);
      setSemester(resolvedSemester);

      if (!resolvedSessionId) {
        setAllCourses([]);
        setAssignedCourseIds([]);
        setLoading(false);
        return;
      }

      const { data: assignmentRows } = await supabase
        .from("lecturer_course_assignments")
        .select("id")
        .eq("lecturer_id", lecturerProfile.id)
        .eq("session_id", resolvedSessionId)
        .eq("semester", resolvedSemester);
      const assignmentIds = (assignmentRows ?? []).map((row) => row.id);
      if (!assignmentIds.length) {
        setAllCourses([]);
        setAssignedCourseIds([]);
        setLoading(false);
        return;
      }

      const { data: assignmentCourses } = await supabase
        .from("lecturer_assignment_courses")
        .select("course_id")
        .in("assignment_id", assignmentIds);
      const courseIds = Array.from(new Set((assignmentCourses ?? []).map((r) => r.course_id)));
      setAssignedCourseIds(courseIds);

      if (!courseIds.length) {
        setAllCourses([]);
        setLoading(false);
        return;
      }

      const { data: courseRows } = await supabase
        .from("courses")
        .select("id, code, title, unit, level, semester, faculties(name), departments(name)")
        .in("id", courseIds)
        .order("code", { ascending: true });
      setAllCourses(
        ((courseRows ?? []) as CourseDbRow[]).map((c) => ({
          id: c.id,
          code: c.code,
          title: c.title,
          unit: Number(c.unit ?? 0),
          faculty: firstRelation(c.faculties)?.name ?? "",
          department: firstRelation(c.departments)?.name ?? "",
          level: c.level,
          semester: c.semester,
        }))
      );

      const { data: submittedRows } = await supabase
        .from("course_results")
        .select("id, updated_at, courses(code, title)")
        .eq("lecturer_id", lecturerProfile.id)
        .eq("session_id", resolvedSessionId)
        .eq("semester", resolvedSemester)
        .eq("status", "submitted")
        .order("updated_at", { ascending: false });
      setSubmittedResults(
        (submittedRows ?? []).map((r) => ({
          id: r.id,
          courseCode: firstRelation(r.courses)?.code ?? "N/A",
          courseTitle: firstRelation(r.courses)?.title ?? "Untitled Course",
          updatedAt: r.updated_at,
        }))
      );
      setLoading(false);
    };

    load();
  }, []);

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

  if (!profile && loading) return null;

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

        {error && (
          <div className="border border-red-200 bg-red-50 rounded-xl p-4 text-sm text-red-700">{error}</div>
        )}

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

        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Submitted Results</h2>
            <p className="text-xs text-gray-300 mt-1">Visible to student/admin portals</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold">Last Submitted</th>
                </tr>
              </thead>
              <tbody>
                {submittedResults.map((item) => (
                  <tr key={item.id} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.courseCode}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{item.courseTitle}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {new Date(item.updatedAt).toLocaleString("en-GB")}
                    </td>
                  </tr>
                ))}
                {submittedResults.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td className="px-4 py-10 text-sm text-gray-600 text-center" colSpan={3}>
                      No submitted results yet for {session} • {semester}.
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