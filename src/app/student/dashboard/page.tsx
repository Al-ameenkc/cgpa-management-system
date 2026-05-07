"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaSignOutAlt } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type StudentProfile = {
  fullName: string;
  matric: string;
  dob: string;
  faculty: string;
  department: string;
  level: string;
  passportDataUrl?: string | null;
  isLoginEnabled: boolean;
  isCourseRegEnabled: boolean;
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

type CourseRegistration = {
  id: string;
  matric: string;
  courseId: string;
  session: string;
  semester: string;
  createdAt: string;
};

type LecturerAssignmentRow = {
  id: string;
  created_at: string;
  lecturers: { full_name: string }[] | { full_name: string } | null;
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

function firstRelation<T>(value: T[] | T | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [pageError, setPageError] = useState("");
  const [checking, setChecking] = useState(true);

  const [assignedCourses, setAssignedCourses] = useState<Course[]>([]);
  const [lecturersByCourseId, setLecturersByCourseId] = useState<Map<string, string[]>>(new Map());
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const [session, setSession] = useState("2025/2026");
  const [semester, setSemester] = useState("2nd Semester");

  const loadAndSync = async () => {
    setChecking(true);
    setPageError("");
    try {
      const rawProfile = localStorage.getItem("studentProfile");
      if (!rawProfile) {
        router.push("/student-login");
        return;
      }

      let p: StudentProfile | null = null;
      try {
        p = JSON.parse(rawProfile) as StudentProfile;
      } catch {
        router.push("/student-login");
        return;
      }

      // show something immediately while DB sync runs
      setProfile(p);

      const { data: s } = await supabase
        .from("students")
        .select(
          "id, full_name, matric, dob, level, passport_url, is_login_enabled, is_course_reg_enabled, faculty_id, department_id, faculties(name), departments(name)"
        )
        .ilike("matric", p!.matric)
        .maybeSingle();

      if (s) {
        const synced: StudentProfile = {
          fullName: s.full_name,
          matric: s.matric,
          dob: String(s.dob),
          faculty: firstRelation((s as any).faculties)?.name ?? "",
          department: firstRelation((s as any).departments)?.name ?? "",
          level: s.level,
          passportDataUrl: s.passport_url ?? null,
          isLoginEnabled: s.is_login_enabled,
          isCourseRegEnabled: s.is_course_reg_enabled,
        };
        localStorage.setItem("studentProfile", JSON.stringify(synced));
        p = synced;
      }

      if (p && !p.isLoginEnabled) {
        setBlocked(true);
        setProfile(p);
        return;
      }

      setBlocked(false);
      setProfile(p);

      if (!s) {
        setPageError("Could not sync your profile from database. Showing cached session data.");
      }

      if (s) {
        const { data: currentSession } = await supabase
          .from("academic_sessions")
          .select("id, name, is_active")
          .eq("is_active", true)
          .maybeSingle();
        const validSemesters = ["1st Semester", "2nd Semester", "Summer"];
        let resolvedSemester =
          (() => {
            const raw = localStorage.getItem("studentRegistrationMeta");
            if (!raw) return "2nd Semester";
            try {
              const meta = JSON.parse(raw) as { semester?: string };
              if (meta.semester && validSemesters.includes(meta.semester)) return meta.semester;
            } catch {}
            return "2nd Semester";
          })();

        let resolvedSessionId = currentSession?.id ?? "";
        let resolvedSessionName = currentSession?.name ?? "";

        const { data: settingsRow, error: settingsErr } = await supabase
          .from("system_settings")
          .select("current_session_id, current_semester")
          .eq("id", 1)
          .maybeSingle();

        if (!settingsErr && settingsRow?.current_session_id) {
          const { data: configuredSession } = await supabase
            .from("academic_sessions")
            .select("id, name")
            .eq("id", settingsRow.current_session_id)
            .maybeSingle();
          if (configuredSession) {
            resolvedSessionId = configuredSession.id;
            resolvedSessionName = configuredSession.name;
          }
          if (settingsRow.current_semester && validSemesters.includes(settingsRow.current_semester)) {
            resolvedSemester = settingsRow.current_semester;
          }
        }
        setSemester(resolvedSemester);

        if (!resolvedSessionId) {
          const { data: fallback } = await supabase
            .from("academic_sessions")
            .select("id, name")
            .order("name", { ascending: false })
            .limit(1)
            .maybeSingle();
          resolvedSessionId = fallback?.id ?? "";
          resolvedSessionName = fallback?.name ?? "2025/2026";
        }
        setSession(resolvedSessionName);

        if (resolvedSessionId) {
          const { data: groupAssignment } = await supabase
            .from("group_course_assignments")
            .select("id")
            .eq("faculty_id", (s as any).faculty_id)
            .eq("department_id", (s as any).department_id)
            .eq("level", s.level)
            .eq("session_id", resolvedSessionId)
            .eq("semester", resolvedSemester)
            .maybeSingle();

          if (!groupAssignment) {
            setAssignedCourses([]);
            setRegistrations([]);
            setLoadingCourses(false);
            return;
          }

          const { data: groupCourses } = await supabase
            .from("group_assignment_courses")
            .select("course_id")
            .eq("assignment_id", groupAssignment.id);
          const courseIds = (groupCourses ?? []).map((x) => x.course_id);
          if (!courseIds.length) {
            setAssignedCourses([]);
            setRegistrations([]);
            setLoadingCourses(false);
            return;
          }

          const { data: courseRows } = await supabase
            .from("courses")
            .select("id, code, title, unit, level, semester, faculties(name), departments(name)")
            .in("id", courseIds)
            .order("code", { ascending: true });
          const mappedCourses: Course[] = (courseRows ?? []).map((c: any) => ({
            id: c.id,
            code: c.code,
            title: c.title,
            unit: c.unit,
            faculty: firstRelation(c.faculties)?.name ?? "",
            department: firstRelation(c.departments)?.name ?? "",
            level: c.level,
            semester: c.semester,
          }));
          setAssignedCourses(mappedCourses);

          const { data: lecturerAssignments } = await supabase
            .from("lecturer_course_assignments")
            .select("id, created_at, lecturers(full_name)")
            .eq("session_id", resolvedSessionId)
            .eq("semester", resolvedSemester);
          const assignmentIds = (lecturerAssignments ?? []).map((x) => x.id);
          if (!assignmentIds.length) {
            setLecturersByCourseId(new Map());
          } else {
            const { data: lecturerCourseRows } = await supabase
              .from("lecturer_assignment_courses")
              .select("assignment_id, course_id")
              .in("assignment_id", assignmentIds);

            const sortedAssignments = [...((lecturerAssignments ?? []) as LecturerAssignmentRow[])].sort((a, b) =>
              String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""))
            );
            const namesByAssignmentId = new Map<string, string>();
            for (const assignment of sortedAssignments) {
              namesByAssignmentId.set(assignment.id, firstRelation(assignment.lecturers)?.full_name ?? "Not Assigned");
            }

            const map = new Map<string, string[]>();
            for (const row of lecturerCourseRows ?? []) {
              const lecturerName = namesByAssignmentId.get(row.assignment_id) ?? "Not Assigned";
              const list = map.get(row.course_id) ?? [];
              if (!list.includes(lecturerName)) list.push(lecturerName);
              map.set(row.course_id, list);
            }
            setLecturersByCourseId(map);
          }

          const { data: regRows } = await supabase
            .from("course_registrations")
            .select("id, course_id, created_at")
            .eq("student_id", s.id)
            .eq("session_id", resolvedSessionId)
            .eq("semester", resolvedSemester);
          const mappedRegs: CourseRegistration[] = (regRows ?? []).map((r: any) => ({
            id: r.id,
            matric: s.matric,
            courseId: r.course_id,
            session: resolvedSessionName,
            semester: resolvedSemester,
            createdAt: r.created_at,
          }));
          setRegistrations(mappedRegs);
        }
      }
    } catch {
      setPageError("Something went wrong loading dashboard data. Please refresh.");
    } finally {
      setLoadingCourses(false);
      setChecking(false);
    }
  };

  useEffect(() => {
    loadAndSync();
    const onFocus = () => loadAndSync();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = () => {
    localStorage.removeItem("studentProfile");
    router.push("/student-login");
  };

  const registeredCourseIds = useMemo(() => {
    if (!profile) return [];
    return registrations
      .filter(
        (r) =>
          r.matric.toUpperCase() === profile.matric.toUpperCase() &&
          r.session === session &&
          r.semester === semester
      )
      .map((r) => r.courseId);
  }, [registrations, profile, session, semester]);

  const registeredCourses = useMemo(() => {
    const idSet = new Set(registeredCourseIds);
    return assignedCourses.filter((c) => idSet.has(c.id));
  }, [assignedCourses, registeredCourseIds]);

  const totalUnits = useMemo(
    () => registeredCourses.reduce((sum, c) => sum + (Number(c.unit) || 0), 0),
    [registeredCourses]
  );

  if (checking && !profile) {
    return (
      <main className="min-h-screen bg-white p-4 md:p-8">
        <div className="max-w-4xl mx-auto border border-gray-300 rounded-2xl p-6 text-sm text-gray-700">
          Loading dashboard...
        </div>
      </main>
    );
  }

  if (!profile) return null;

  if (blocked) {
    return (
      <main className="min-h-screen bg-white p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
            <p className="text-sm text-gray-300">Student Portal</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Access Denied</h1>
            <p className="text-sm text-gray-200 mt-2">Your login access has been disabled by admin.</p>
            <div className="mt-4">
              <button onClick={logout} className={buttonClass}>
                Logout
              </button>
            </div>
          </div>
        </div>

        {pageError && (
          <div className="border border-red-200 bg-red-50 rounded-2xl p-4 text-sm text-red-700">
            {pageError}
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Student Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Welcome, {profile.fullName}
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                {profile.matric} • {profile.faculty} • {profile.department} • {profile.level} Level
              </p>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
            >
              <FaSignOutAlt className="text-xs" />
              Logout
            </button>
          </div>
        </div>

        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-lg font-semibold text-black">Assigned Courses For Your Group</h2>
              <p className="text-sm text-gray-700 mt-1">
                {session} • {semester} • Assigned:{" "}
                <span className="font-semibold text-black">{assignedCourses.length}</span>
              </p>
            </div>
            <Link href="/student/course-registration" className={buttonClass}>
              Go to Course Registration
            </Link>
          </div>

          {loadingCourses ? (
            <div className="mt-4 border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
              Loading assigned courses...
            </div>
          ) : assignedCourses.length === 0 ? (
            <div className="mt-4 border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
              No course has been assigned to your group yet.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {assignedCourses.map((c) => {
                const isRegistered = registeredCourseIds.includes(c.id);
                return (
                  <div key={c.id} className="border border-gray-300 rounded-xl p-4">
                    <p className="text-sm font-semibold text-black">
                      {c.code} • {c.unit} Unit(s)
                    </p>
                    <p className="text-sm text-black mt-1">{c.title}</p>
                    <p className="text-xs text-black mt-1">
                      Lecturer(s):{" "}
                      <span className="font-semibold text-black">
                        {(lecturersByCourseId.get(c.id) ?? ["Not Assigned"]).join(", ")}
                      </span>
                    </p>
                    <p className="text-xs text-black mt-2">
                      Status:{" "}
                      <span className={isRegistered ? "font-semibold text-black" : "font-semibold text-black"}>
                        {isRegistered ? "Registered" : "Not Registered"}
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ✅ Current Registered Courses */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-lg font-semibold text-black">Current Registered Courses</h2>
              <p className="text-sm text-gray-700 mt-1">
                {session} • {semester} • Total Units:{" "}
                <span className="font-semibold text-black">{totalUnits}</span>
              </p>
            </div>

            <Link href="/student/course-registration" className={buttonClass}>
              Go to Course Registration
            </Link>
          </div>

          {registeredCourses.length === 0 ? (
            <div className="mt-4 border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
              No course registered yet.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {registeredCourses.map((c) => (
                <div key={c.id} className="border border-gray-300 rounded-xl p-4">
                  <p className="text-sm font-semibold text-black">
                    {c.code} • {c.unit} Unit(s)
                  </p>
                  <p className="text-sm text-black mt-1">{c.title}</p>
                  <p className="text-xs text-black mt-1">
                    Lecturer(s):{" "}
                    <span className="font-semibold text-black">
                      {(lecturersByCourseId.get(c.id) ?? ["Not Assigned"]).join(", ")}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="border border-gray-300 rounded-2xl p-4">
          <h2 className="text-lg font-semibold text-black mb-3">Quick Actions</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/student/course-registration" className={buttonClass}>
              Course Registration
            </Link>
            <Link href="/student/registered-courses" className={buttonClass}>
              Print Course Form
            </Link>
            <Link href="/student/exam-card" className={buttonClass}>
              Print Exam Card
            </Link>
            <Link href="/student/results" className={buttonClass}>
              View Results
            </Link>
            <Link href="/student/analytics" className={buttonClass}>
              View Analytics
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}