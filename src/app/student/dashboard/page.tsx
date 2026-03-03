"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaSignOutAlt } from "react-icons/fa";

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

type CourseRegistration = {
  id: string;
  matric: string;
  courseId: string;
  session: string;
  semester: string;
  createdAt: string;
};

const STUDENTS_KEY = "miu_students_v1";
const COURSES_KEY = "miu_courses_v1";
const COURSE_REG_KEY = "miu_course_registrations_v1";

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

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

export default function StudentDashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [blocked, setBlocked] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);

  const session = "2025/2026";
  const semester = "2nd Semester";

  const loadAndSync = () => {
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

    const students = safeReadJSON<Student[]>(STUDENTS_KEY, []);
    const s = Array.isArray(students)
      ? students.find((x) => x.matric.toUpperCase() === p!.matric.toUpperCase())
      : null;

    if (s) {
      const synced: StudentProfile = {
        fullName: s.fullName,
        matric: s.matric,
        dob: s.dob,
        faculty: s.faculty,
        department: s.department,
        level: s.level,
        passportDataUrl: s.passportDataUrl ?? null,
        isLoginEnabled: s.isLoginEnabled,
        isCourseRegEnabled: s.isCourseRegEnabled,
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

    const allCourses = safeReadJSON<Course[]>(COURSES_KEY, []);
    setCourses(Array.isArray(allCourses) ? allCourses : []);

    const regs = safeReadJSON<CourseRegistration[]>(COURSE_REG_KEY, []);
    setRegistrations(Array.isArray(regs) ? regs : []);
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

  const registeredCourses = useMemo(() => {
    if (!profile) return [];
    const myIds = registrations
      .filter(
        (r) =>
          r.matric.toUpperCase() === profile.matric.toUpperCase() &&
          r.session === session &&
          r.semester === semester
      )
      .map((r) => r.courseId);

    const map = new Map(courses.map((c) => [c.id, c]));
    return myIds.map((id) => map.get(id)).filter(Boolean) as Course[];
  }, [registrations, courses, profile]);

  const totalUnits = useMemo(
    () => registeredCourses.reduce((sum, c) => sum + (Number(c.unit) || 0), 0),
    [registeredCourses]
  );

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
                  <p className="text-sm text-gray-800 mt-1">{c.title}</p>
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