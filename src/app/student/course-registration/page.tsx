"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft, FaPrint, FaTrash } from "react-icons/fa";

type StudentProfile = {
  fullName: string;
  matric: string;
  faculty: string;
  department: string;
  level: string;
  passportDataUrl?: string | null;
  isCourseRegEnabled?: boolean;
};

type Student = {
  id: string;
  fullName: string;
  matric: string;
  dob: string;
  faculty: string;
  department: string;
  level: string;
  passportDataUrl?: string;
  isLoginEnabled: boolean;
  isCourseRegEnabled: boolean;
  createdAt: string;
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

type GroupAssignment = {
  id: string;
  faculty: string;
  department: string;
  level: string;
  semester: string;
  session: string;
  courseIds: string[];
  createdAt: string;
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

type CourseRegistration = {
  id: string; // MATRIC__COURSEID__SESSION__SEM
  matric: string;
  courseId: string;
  session: string;
  semester: string;
  createdAt: string;
};

const STUDENTS_KEY = "miu_students_v1";
const COURSES_KEY = "miu_courses_v1";
const GROUP_ASSIGN_KEY = "miu_group_assignments_v1";
const LECTURER_ASSIGN_KEY = "miu_lecturer_assignments_v1";
const COURSE_REG_KEY = "miu_course_registrations_v1";

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

const lightBtn =
  "px-4 py-2 rounded-lg bg-white text-black text-sm border border-black hover:bg-gray-100 active:bg-black active:text-white transition";

function buildGroupAssignmentId(
  faculty: string,
  department: string,
  level: string,
  semester: string,
  session: string
) {
  return `GRP__${faculty}__${department}__${level}__${semester}__${session}`
    .toUpperCase()
    .replace(/\s+/g, "_");
}

function regId(matric: string, courseId: string, session: string, semester: string) {
  return `${matric}__${courseId}__${session}__${semester}`.toUpperCase().replace(/\s+/g, "_");
}

function safeReadJSON<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export default function StudentCourseRegistrationPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [blockMsg, setBlockMsg] = useState("");

  const [session] = useState("2025/2026");
  const [semester] = useState("2nd Semester");

  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [groupAssignments, setGroupAssignments] = useState<GroupAssignment[]>([]);
  const [lecturerAssignments, setLecturerAssignments] = useState<LecturerAssignment[]>([]);
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);

  // load + sync access
  const load = () => {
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

    // sync access from admin DB
    const students = safeReadJSON<Student[]>(STUDENTS_KEY, []);
    const s = Array.isArray(students)
      ? students.find((x) => x.matric.toUpperCase() === p!.matric.toUpperCase())
      : null;

    if (s && !s.isCourseRegEnabled) {
      setBlocked(true);
      setBlockMsg("Course registration access denied by admin.");
    } else {
      setBlocked(false);
      setBlockMsg("");
    }

    setProfile(p);

    const courses = safeReadJSON<Course[]>(COURSES_KEY, []);
    setAllCourses(Array.isArray(courses) ? courses : []);

    const ga = safeReadJSON<GroupAssignment[]>(GROUP_ASSIGN_KEY, []);
    setGroupAssignments(Array.isArray(ga) ? ga : []);

    const la = safeReadJSON<LecturerAssignment[]>(LECTURER_ASSIGN_KEY, []);
    setLecturerAssignments(Array.isArray(la) ? la : []);

    const regs = safeReadJSON<CourseRegistration[]>(COURSE_REG_KEY, []);
    setRegistrations(Array.isArray(regs) ? regs : []);
  };

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentGroupAssignment = useMemo(() => {
    if (!profile) return null;
    const id = buildGroupAssignmentId(
      profile.faculty,
      profile.department,
      profile.level,
      semester,
      session
    );
    return groupAssignments.find((g) => g.id === id) ?? null;
  }, [groupAssignments, profile, semester, session]);

  const assignedCourses = useMemo(() => {
    if (!currentGroupAssignment) return [];
    const allowed = new Set(currentGroupAssignment.courseIds);
    return allCourses
      .filter((c) => allowed.has(c.id))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [allCourses, currentGroupAssignment]);

  const lecturerForCourseId = useMemo(() => {
    const map = new Map<string, string>();
    lecturerAssignments
      .filter((a) => a.session === session && a.semester === semester)
      .forEach((a) => {
        a.courseIds.forEach((cid) => map.set(cid, a.lecturerName));
      });
    return map;
  }, [lecturerAssignments, session, semester]);

  const myRegisteredCourseIds = useMemo(() => {
    if (!profile) return new Set<string>();
    const ids = registrations
      .filter(
        (r) =>
          r.matric.toUpperCase() === profile.matric.toUpperCase() &&
          r.session === session &&
          r.semester === semester
      )
      .map((r) => r.courseId);
    return new Set(ids);
  }, [registrations, profile, session, semester]);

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

  const persistRegistrations = (next: CourseRegistration[]) => {
    localStorage.setItem(COURSE_REG_KEY, JSON.stringify(next));
    setRegistrations(next);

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

  const registerCourse = (courseId: string) => {
    if (!profile) return;
    if (blocked) return;

    const id = regId(profile.matric, courseId, session, semester);

    // already registered?
    if (registrations.some((r) => r.id === id)) return;

    const next: CourseRegistration[] = [
      {
        id,
        matric: profile.matric.toUpperCase(),
        courseId,
        session,
        semester,
        createdAt: new Date().toISOString(),
      },
      ...registrations,
    ];

    persistRegistrations(next);
  };

  const removeCourse = (courseId: string) => {
    if (!profile) return;
    const id = regId(profile.matric, courseId, session, semester);
    const next = registrations.filter((r) => r.id !== id);
    persistRegistrations(next);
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

        {!currentGroupAssignment && (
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
                      <p className="text-sm text-gray-800 mt-1">{c.title}</p>
                      <p className="text-xs text-gray-600 mt-1">
                        Lecturer:{" "}
                        <span className="font-semibold text-gray-800">
                          {lecturerForCourseId.get(c.id) ?? "Not Assigned"}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeCourse(c.id)}
                      className="h-9 w-9 rounded-lg border border-black bg-black text-white hover:bg-gray-800 active:bg-white active:text-black transition flex items-center justify-center"
                      title="Remove course"
                    >
                      <FaTrash className="text-xs" />
                    </button>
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
            {assignedCourses.length === 0 ? (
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
                      <p className="text-sm text-gray-800 mt-1">{c.title}</p>
                      <p className="text-xs text-gray-600 mt-1">
                        Lecturer:{" "}
                        <span className="font-semibold text-gray-800">
                          {lecturerForCourseId.get(c.id) ?? "Not Assigned"}
                        </span>
                      </p>
                    </div>

                    {isRegistered ? (
                      <button
                        type="button"
                        onClick={() => removeCourse(c.id)}
                        disabled={blocked}
                        className={`${lightBtn} ${blocked ? "opacity-60 cursor-not-allowed" : ""}`}
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => registerCourse(c.id)}
                        disabled={blocked}
                        className={`${buttonClass} ${blocked ? "opacity-60 cursor-not-allowed" : ""}`}
                      >
                        Register Course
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