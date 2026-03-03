"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft, FaPrint } from "react-icons/fa";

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

type LecturerAssignment = {
  id: string;
  lecturerUsername: string;
  lecturerName: string;
  courseIds: string[];
  session: string;
  semester: string;
  createdAt: string;
};

const STUDENTS_KEY = "miu_students_v1";
const COURSES_KEY = "miu_courses_v1";
const COURSE_REG_KEY = "miu_course_registrations_v1";
const LECTURER_ASSIGN_KEY = "miu_lecturer_assignments_v1";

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

export default function AdminStudentProfilePage() {
  const params = useParams();
  const router = useRouter();
  const matricParam = String(params.matric ?? "").toUpperCase();

  const [students, setStudents] = useState<Student[]>([]);
  const [student, setStudent] = useState<Student | null>(null);

  const [courses, setCourses] = useState<Course[]>([]);
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);
  const [lecturerAssignments, setLecturerAssignments] = useState<LecturerAssignment[]>([]);

  const session = "2025/2026";
  const semester = "2nd Semester";

  const load = () => {
    const st = safeReadJSON<Student[]>(STUDENTS_KEY, []);
    const list = Array.isArray(st) ? st : [];
    setStudents(list);
    setStudent(list.find((s) => s.matric.toUpperCase() === matricParam) ?? null);

    const c = safeReadJSON<Course[]>(COURSES_KEY, []);
    setCourses(Array.isArray(c) ? c : []);

    const regs = safeReadJSON<CourseRegistration[]>(COURSE_REG_KEY, []);
    setRegistrations(Array.isArray(regs) ? regs : []);

    const la = safeReadJSON<LecturerAssignment[]>(LECTURER_ASSIGN_KEY, []);
    setLecturerAssignments(Array.isArray(la) ? la : []);
  };

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matricParam]);

  const updateStudent = (patch: Partial<Student>) => {
    if (!student) return;
    const updatedStudent = { ...student, ...patch };

    const updatedList = students.map((s) => (s.id === student.id ? updatedStudent : s));
    setStudent(updatedStudent);
    setStudents(updatedList);
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(updatedList));
  };

  const lecturerForCourseId = useMemo(() => {
    const map = new Map<string, string>();
    lecturerAssignments
      .filter((a) => a.session === session && a.semester === semester)
      .forEach((a) => {
        a.courseIds.forEach((cid) => map.set(cid, a.lecturerName));
      });
    return map;
  }, [lecturerAssignments, session, semester]);

  const registeredCourses = useMemo(() => {
    if (!student) return [];

    const myRegs = registrations.filter(
      (r) =>
        r.matric.toUpperCase() === student.matric.toUpperCase() &&
        r.session === session &&
        r.semester === semester
    );

    const courseMap = new Map(courses.map((c) => [c.id, c]));
    const rows = myRegs
      .map((r) => courseMap.get(r.courseId))
      .filter(Boolean) as Course[];

    return rows.sort((a, b) => a.code.localeCompare(b.code));
  }, [registrations, courses, student, session, semester]);

  const totalUnits = useMemo(
    () => registeredCourses.reduce((sum, c) => sum + (Number(c.unit) || 0), 0),
    [registeredCourses]
  );

  const print = () => window.print();

  if (!student) {
    return (
      <main className="min-h-screen bg-white p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
            <p className="text-sm text-gray-300">Admin Portal</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Student Profile</h1>
            <p className="text-sm text-gray-200 mt-2">
              Student not found for matric: <span className="font-semibold">{matricParam}</span>
            </p>

            <div className="mt-4">
              <Link
                href="/admin/students/search"
                className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
              >
                <FaArrowLeft className="text-xs" />
                Back to Search
              </Link>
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
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm no-print">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Student Profile
              </h1>
              <p className="text-sm text-gray-200 mt-2">View full record and access control.</p>
            </div>

            <Link
              href="/admin/students/search"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Search
            </Link>
          </div>
        </div>

        {/* Profile summary */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="h-24 w-20 border border-gray-300 rounded-lg overflow-hidden bg-gray-50 flex items-center justify-center">
                {student.passportDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={student.passportDataUrl} alt="Passport" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[10px] text-gray-500 px-2 text-center">No photo</span>
                )}
              </div>

              <div>
                <p className="text-sm text-gray-600">Student</p>
                <h2 className="text-xl font-bold text-black">{student.fullName}</h2>
                <p className="text-sm text-gray-700 mt-1">
                  {student.matric} • {student.faculty} • {student.department} • {student.level} Level
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  DOB: {new Date(student.dob).toLocaleDateString("en-GB")}
                </p>
              </div>
            </div>

            {/* Access Control */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
              <label className="flex items-center justify-between gap-3 border border-gray-300 rounded-lg p-3">
                <div>
                  <p className="text-sm font-semibold text-black">Login Access</p>
                  <p className="text-xs text-gray-600">Allow student to login</p>
                </div>
                <input
                  type="checkbox"
                  checked={student.isLoginEnabled}
                  onChange={(e) => updateStudent({ isLoginEnabled: e.target.checked })}
                  className="h-5 w-5"
                />
              </label>

              <label className="flex items-center justify-between gap-3 border border-gray-300 rounded-lg p-3">
                <div>
                  <p className="text-sm font-semibold text-black">Course Reg Access</p>
                  <p className="text-xs text-gray-600">Allow course registration</p>
                </div>
                <input
                  type="checkbox"
                  checked={student.isCourseRegEnabled}
                  onChange={(e) => updateStudent({ isCourseRegEnabled: e.target.checked })}
                  className="h-5 w-5"
                />
              </label>
            </div>
          </div>
        </div>

        {/* ✅ Registered Courses Section */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-lg font-semibold text-black">Registered Courses</h3>
              <p className="text-sm text-gray-700 mt-1">
                {session} • {semester} • Total Units:{" "}
                <span className="font-semibold text-black">{totalUnits}</span>
              </p>
            </div>

            <button type="button" onClick={print} className={`${buttonClass} no-print`}>
              <span className="inline-flex items-center gap-2">
                <FaPrint className="text-xs" />
                Print
              </span>
            </button>
          </div>

          {registeredCourses.length === 0 ? (
            <div className="mt-4 border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
              This student has not registered any course for {session} • {semester}.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[950px]">
                <thead className="bg-gray-100">
                  <tr className="text-left text-sm text-black">
                    <th className="px-4 py-3 font-semibold">S/N</th>
                    <th className="px-4 py-3 font-semibold">Course Code</th>
                    <th className="px-4 py-3 font-semibold">Course Title</th>
                    <th className="px-4 py-3 font-semibold text-center">Unit</th>
                    <th className="px-4 py-3 font-semibold">Lecturer</th>
                  </tr>
                </thead>
                <tbody>
                  {registeredCourses.map((c, idx) => (
                    <tr key={c.id} className="border-t border-gray-200">
                      <td className="px-4 py-3 text-sm text-gray-900">{idx + 1}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-black">{c.code}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{c.title}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-900">{c.unit}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {lecturerForCourseId.get(c.id) ?? "Not Assigned"}
                      </td>
                    </tr>
                  ))}

                  <tr className="border-t-2 border-black bg-gray-50">
                    <td colSpan={3} className="px-4 py-3 text-sm font-semibold text-right text-black">
                      Total Units
                    </td>
                    <td className="px-4 py-3 text-sm text-center font-semibold text-black">{totalUnits}</td>
                    <td className="px-4 py-3" />
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        <style jsx global>{`
          @media print {
            .no-print {
              display: none !important;
            }
            body {
              background: white !important;
            }
          }
        `}</style>
      </div>
    </main>
  );
}