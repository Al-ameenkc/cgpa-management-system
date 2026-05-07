"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft, FaPrint } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type StudentProfile = {
  fullName: string;
  matric: string;
  faculty: string;
  department: string;
  level: string;
  passportDataUrl?: string | null;
  isCourseRegEnabled?: boolean;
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

export default function StudentCourseRegistrationPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [studentId, setStudentId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [blockMsg, setBlockMsg] = useState("");

  const [session, setSession] = useState("2025/2026");
  const [semester, setSemester] = useState("2nd Semester");

  const [assignedCourses, setAssignedCourses] = useState<Course[]>([]);
  const [lecturerForCourseId, setLecturerForCourseId] = useState<Map<string, string>>(new Map());
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittingCourseId, setSubmittingCourseId] = useState("");

  const load = async () => {
    setLoading(true);
    const pRaw = localStorage.getItem("studentProfile");
    if (!pRaw) {
      router.push("/student-login");
      return;
    }
    let p: StudentProfile | null = null;
    try {
      p = JSON.parse(pRaw) as StudentProfile;
    } catch {
      router.push("/student-login");
      return;
    }

    const { data: studentRow, error: studentErr } = await supabase
      .from("students")
      .select(
        "id, full_name, matric, level, dob, passport_url, is_login_enabled, is_course_reg_enabled, faculty_id, department_id, faculties(name), departments(name)"
      )
      .ilike("matric", p!.matric)
      .maybeSingle();
    if (studentErr || !studentRow) {
      setLoading(false);
      setBlockMsg("Unable to load student record. Please contact admin.");
      setBlocked(true);
      setProfile(p);
      return;
    }

    const syncedProfile: StudentProfile = {
      fullName: studentRow.full_name,
      matric: studentRow.matric,
      faculty: firstRelation((studentRow as any).faculties)?.name ?? "",
      department: firstRelation((studentRow as any).departments)?.name ?? "",
      level: studentRow.level,
      passportDataUrl: studentRow.passport_url ?? null,
      isCourseRegEnabled: studentRow.is_course_reg_enabled,
    };
    localStorage.setItem("studentProfile", JSON.stringify(syncedProfile));
    setProfile(syncedProfile);
    setStudentId(studentRow.id);

    if (!studentRow.is_course_reg_enabled) {
      setBlocked(true);
      setBlockMsg("Course registration access denied by admin.");
    } else {
      setBlocked(false);
      setBlockMsg("");
    }

    const validSemesters = ["1st Semester", "2nd Semester", "Summer"];
    const metaRaw = localStorage.getItem("studentRegistrationMeta");
    let targetSemester = "2nd Semester";
    if (metaRaw) {
      try {
        const parsed = JSON.parse(metaRaw) as { semester?: string };
        if (parsed?.semester && validSemesters.includes(parsed.semester)) {
          targetSemester = parsed.semester;
        }
      } catch {}
    }
    let targetSessionId = "";
    let targetSessionName = "";

    const { data: settingsRow, error: settingsErr } = await supabase
      .from("system_settings")
      .select("current_session_id, current_semester")
      .eq("id", 1)
      .maybeSingle();
    if (!settingsErr && settingsRow?.current_semester && validSemesters.includes(settingsRow.current_semester)) {
      targetSemester = settingsRow.current_semester;
    }
    setSemester(targetSemester);

    if (!settingsErr && settingsRow?.current_session_id) {
      const { data: configuredSession } = await supabase
        .from("academic_sessions")
        .select("id, name, is_active")
        .eq("id", settingsRow.current_session_id)
        .maybeSingle();
      if (configuredSession) {
        targetSessionId = configuredSession.id;
        targetSessionName = configuredSession.name;
      }
    }

    if (!targetSessionId) {
      const { data: currentSession } = await supabase
        .from("academic_sessions")
        .select("id, name, is_active")
        .eq("is_active", true)
        .maybeSingle();
      if (currentSession) {
        targetSessionId = currentSession.id;
        targetSessionName = currentSession.name;
      }
    }

    if (!targetSessionId) {
      const { data: fallbackSession } = await supabase
        .from("academic_sessions")
        .select("id, name")
        .order("name", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (fallbackSession) {
        targetSessionId = fallbackSession.id;
        targetSessionName = fallbackSession.name;
      }
    }

    if (targetSessionId) {
      setSession(targetSessionName);
      setSessionId(targetSessionId);
      localStorage.setItem(
        "studentRegistrationMeta",
        JSON.stringify({ session: targetSessionName, semester: targetSemester })
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const loadAssigned = async () => {
      if (!studentId || !sessionId || !semester) return;

      const { data: studentRow } = await supabase
        .from("students")
        .select("faculty_id, department_id, level")
        .eq("id", studentId)
        .maybeSingle();
      if (!studentRow) return;

      const { data: groupAssignment } = await supabase
        .from("group_course_assignments")
        .select("id")
        .eq("faculty_id", (studentRow as any).faculty_id)
        .eq("department_id", (studentRow as any).department_id)
        .eq("level", (studentRow as any).level)
        .eq("session_id", sessionId)
        .eq("semester", semester)
        .maybeSingle();

      if (!groupAssignment) {
        setAssignedCourses([]);
        return;
      }

      const { data: groupCourses } = await supabase
        .from("group_assignment_courses")
        .select("course_id")
        .eq("assignment_id", groupAssignment.id);
      const courseIds = (groupCourses ?? []).map((x) => x.course_id);
      if (!courseIds.length) {
        setAssignedCourses([]);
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
        .eq("session_id", sessionId)
        .eq("semester", semester);
      const assignmentIds = (lecturerAssignments ?? []).map((x) => x.id);
      if (!assignmentIds.length) {
        setLecturerForCourseId(new Map());
      } else {
        const { data: lecturerCourseRows } = await supabase
          .from("lecturer_assignment_courses")
          .select("assignment_id, course_id")
          .in("assignment_id", assignmentIds);

        const sortedAssignments = [...((lecturerAssignments ?? []) as LecturerAssignmentRow[])].sort((a, b) =>
          String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""))
        );
        const nameByAssignment = new Map<string, string>();
        for (const a of sortedAssignments) {
          nameByAssignment.set(a.id, firstRelation(a.lecturers)?.full_name ?? "Not Assigned");
        }
        const map = new Map<string, string>();
        for (const row of lecturerCourseRows ?? []) {
          if (!map.has(row.course_id)) {
            map.set(row.course_id, nameByAssignment.get(row.assignment_id) ?? "Not Assigned");
          }
        }
        setLecturerForCourseId(map);
      }

      const { data: regRows } = await supabase
        .from("course_registrations")
        .select("id, course_id, created_at")
        .eq("student_id", studentId)
        .eq("session_id", sessionId)
        .eq("semester", semester);
      const mappedRegs: CourseRegistration[] = (regRows ?? []).map((r: any) => ({
        id: r.id,
        matric: profile?.matric ?? "",
        courseId: r.course_id,
        session,
        semester,
        createdAt: r.created_at,
      }));
      setRegistrations(mappedRegs);
    };

    loadAssigned();
  }, [studentId, sessionId, semester, session, profile?.matric]);

  const myRegisteredCourseIds = useMemo(() => {
    if (!profile) return new Set<string>();
    const ids = registrations.map((r) => r.courseId);
    return new Set(ids);
  }, [registrations, profile]);

  const registeredCourses = useMemo(() => {
    const map = new Map(assignedCourses.map((c) => [c.id, c]));
    return Array.from(myRegisteredCourseIds)
      .map((id) => map.get(id))
      .filter(Boolean) as Course[];
  }, [assignedCourses, myRegisteredCourseIds]);

  const totalUnits = useMemo(
    () => registeredCourses.reduce((sum, c) => sum + (Number(c.unit) || 0), 0),
    [registeredCourses]
  );

  const persistRegistrations = () => {
    // also refresh slip data for print page
    if (!profile) return;
    localStorage.setItem(
      "studentRegisteredCourses",
      JSON.stringify(
        registeredCourses.map((c) => ({
          code: c.code,
          title: c.title,
          unit: c.unit,
          lecturer: lecturerForCourseId.get(c.id) ?? "Not Assigned",
        }))
      )
    );
  };

  useEffect(() => {
    persistRegistrations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registeredCourses, lecturerForCourseId, profile?.matric, session, semester]);

  const registerCourse = async (courseId: string) => {
    if (!profile || !studentId || !sessionId) return;
    if (blocked) return;
    const selectedCourse = assignedCourses.find((c) => c.id === courseId);
    const ok = window.confirm(
      `Are you sure you want to register ${selectedCourse?.code ?? "this course"}? You cannot unregister it yourself after registration.`
    );
    if (!ok) return;
    setSubmittingCourseId(courseId);
    const { error } = await supabase.from("course_registrations").upsert(
      {
        student_id: studentId,
        course_id: courseId,
        session_id: sessionId,
        semester,
      },
      { onConflict: "student_id,course_id,session_id,semester" }
    );
    if (error) {
      setSubmittingCourseId("");
      alert(`Unable to register course: ${error.message}`);
      return;
    }
    setSubmittingCourseId("");
    alert("Course registered successfully. Any unregister action must be done by admin.");
    await load();
  };

  if (!profile) return null;

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Student Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Course Registration
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                {profile.matric} • {profile.faculty} • {profile.department} • {profile.level} Level
              </p>
              <p className="text-xs text-gray-300 mt-2">
                {session} • {semester}
              </p>
            </div>

            <Link
              href="/student/dashboard"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Dashboard
            </Link>
          </div>
        </div>

        {blocked && (
          <div className="border border-red-200 bg-red-50 rounded-2xl p-4 md:p-5">
            <p className="text-sm text-red-700 font-semibold">{blockMsg}</p>
            <p className="text-sm text-red-600 mt-1">Please contact your department/admin.</p>
          </div>
        )}

        {!loading && assignedCourses.length === 0 && (
          <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
            <p className="text-sm text-gray-700">
              No course assignment found for your group. Admin must assign courses in{" "}
              <span className="font-semibold text-black">/admin/assignments</span>.
            </p>
          </div>
        )}

        {/* ✅ Registered Courses Card */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-lg font-semibold text-black">Registered Courses</h2>
              <p className="text-sm text-gray-700 mt-1">
                Total Units: <span className="font-semibold text-black">{totalUnits}</span>
              </p>
            </div>

            <Link
              href="/student/registered-courses"
              className={`${buttonClass} inline-flex items-center gap-2`}
            >
              <FaPrint className="text-xs" />
              Print Course Form
            </Link>
            <Link
              href="/student/exam-card"
              className={`${buttonClass} inline-flex items-center gap-2`}
            >
              <FaPrint className="text-xs" />
              Print Exam Card
            </Link>
          </div>

          {registeredCourses.length === 0 ? (
            <div className="mt-4 border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
              You have not registered any course yet.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {registeredCourses.map((c) => (
                <div key={c.id} className="border border-gray-300 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-black">
                        {c.code} • {c.unit} Unit(s)
                      </p>
                      <p className="text-sm text-black mt-1">{c.title}</p>
                      <p className="text-xs text-black mt-1">
                        Lecturer:{" "}
                        <span className="font-semibold text-black">
                          {lecturerForCourseId.get(c.id) ?? "Not Assigned"}
                        </span>
                      </p>
                    </div>
                    <span className="text-xs text-black font-semibold border border-black rounded-lg px-2 py-1 h-fit">
                      Registered
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ✅ Assigned Courses List */}
        <div className="border border-gray-300 rounded-2xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Available Courses</h2>
            <p className="text-xs text-gray-300 mt-1">
              Click “Register Course” to add it.
            </p>
          </div>

          <div className="p-4 md:p-6 space-y-3">
            {loading ? (
              <div className="border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
                Loading assigned courses...
              </div>
            ) : assignedCourses.length === 0 ? (
              <div className="border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
                No assigned courses available.
              </div>
            ) : (
              assignedCourses.map((c) => {
                const isRegistered = myRegisteredCourseIds.has(c.id);
                return (
                  <div
                    key={c.id}
                    className="border border-gray-300 rounded-2xl p-4 flex items-start justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-black">
                        {c.code} • {c.unit} Unit(s)
                      </p>
                      <p className="text-sm text-black mt-1">{c.title}</p>
                      <p className="text-xs text-black mt-1">
                        Lecturer:{" "}
                        <span className="font-semibold text-black">
                          {lecturerForCourseId.get(c.id) ?? "Not Assigned"}
                        </span>
                      </p>
                    </div>

                    {isRegistered ? (
                      <span className="text-xs border border-black rounded-lg px-3 py-2 text-black">
                        Already Registered (Only Admin Can Remove)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => registerCourse(c.id)}
                        disabled={blocked || submittingCourseId === c.id}
                        className={`${buttonClass} ${blocked ? "opacity-60 cursor-not-allowed" : ""}`}
                      >
                        {submittingCourseId === c.id ? "Registering..." : "Register Course"}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </main>
  );
}