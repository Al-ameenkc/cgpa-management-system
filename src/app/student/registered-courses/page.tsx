"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type RegisteredCourse = {
  id: string;
  code: string;
  title: string;
  unit: number;
  lecturer: string;
};

type StudentProfile = {
  id: string;
  fullName: string;
  matric: string;
  faculty: string;
  department: string;
  level: string;
  passportDataUrl?: string | null;
};

type SessionMeta = {
  sessionId: string;
  session: string;
  semester: string;
};

type LecturerAssignmentRow = {
  id: string;
  created_at: string;
  lecturers: { full_name: string }[] | { full_name: string } | null;
};

function firstRelation<T>(value: T[] | T | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default function RegisteredCoursesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [printDate, setPrintDate] = useState("—");
  const [registeredCourses, setRegisteredCourses] = useState<RegisteredCourse[]>([]);
  const [registrationMeta, setRegistrationMeta] = useState<SessionMeta>({
    sessionId: "",
    session: "Not Set",
    semester: "2nd Semester",
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const rawProfile = localStorage.getItem("studentProfile");
      if (!rawProfile) {
        router.push("/student-login");
        return;
      }

      let parsedProfile: { matric?: string } | null = null;
      try {
        parsedProfile = JSON.parse(rawProfile) as { matric?: string };
      } catch {
        router.push("/student-login");
        return;
      }

      const { data: studentRow } = await supabase
        .from("students")
        .select("id, full_name, matric, level, passport_url, faculties(name), departments(name)")
        .ilike("matric", parsedProfile?.matric ?? "")
        .maybeSingle();

      if (!studentRow) {
        setLoading(false);
        return;
      }

      const currentStudent: StudentProfile = {
        id: studentRow.id,
        fullName: studentRow.full_name,
        matric: studentRow.matric,
        faculty: firstRelation((studentRow as { faculties: { name: string }[] | { name: string } | null }).faculties)?.name ?? "",
        department:
          firstRelation((studentRow as { departments: { name: string }[] | { name: string } | null }).departments)?.name ?? "",
        level: studentRow.level,
        passportDataUrl: studentRow.passport_url ?? null,
      };
      setStudent(currentStudent);

      const validSemesters = ["1st Semester", "2nd Semester", "Summer"];
      let resolvedSessionId = "";
      let resolvedSessionName = "Not Set";
      let resolvedSemester = "2nd Semester";

      const { data: settingsRow } = await supabase
        .from("system_settings")
        .select("current_session_id, current_semester")
        .eq("id", 1)
        .maybeSingle();

      if (settingsRow?.current_semester && validSemesters.includes(settingsRow.current_semester)) {
        resolvedSemester = settingsRow.current_semester;
      }

      if (settingsRow?.current_session_id) {
        const { data: configuredSession } = await supabase
          .from("academic_sessions")
          .select("id, name")
          .eq("id", settingsRow.current_session_id)
          .maybeSingle();
        if (configuredSession) {
          resolvedSessionId = configuredSession.id;
          resolvedSessionName = configuredSession.name;
        }
      }

      if (!resolvedSessionId) {
        const { data: fallbackSession } = await supabase
          .from("academic_sessions")
          .select("id, name")
          .eq("is_active", true)
          .maybeSingle();
        if (fallbackSession) {
          resolvedSessionId = fallbackSession.id;
          resolvedSessionName = fallbackSession.name;
        }
      }

      setRegistrationMeta({
        sessionId: resolvedSessionId,
        session: resolvedSessionName,
        semester: resolvedSemester,
      });

      if (!resolvedSessionId) {
        setRegisteredCourses([]);
        setLoading(false);
        return;
      }

      const { data: regRows } = await supabase
        .from("course_registrations")
        .select("course_id")
        .eq("student_id", currentStudent.id)
        .eq("session_id", resolvedSessionId)
        .eq("semester", resolvedSemester);
      const courseIds = (regRows ?? []).map((r) => r.course_id);

      if (!courseIds.length) {
        setRegisteredCourses([]);
        setLoading(false);
        return;
      }

      const [{ data: courseRows }, { data: lecturerAssignments }] = await Promise.all([
        supabase.from("courses").select("id, code, title, unit").in("id", courseIds).order("code", { ascending: true }),
        supabase
          .from("lecturer_course_assignments")
          .select("id, created_at, lecturers(full_name)")
          .eq("session_id", resolvedSessionId)
          .eq("semester", resolvedSemester),
      ]);

      const assignmentIds = (lecturerAssignments ?? []).map((a) => a.id);
      const lecturerMap = new Map<string, string>();
      if (assignmentIds.length) {
        const { data: lecturerCourseRows } = await supabase
          .from("lecturer_assignment_courses")
          .select("assignment_id, course_id")
          .in("assignment_id", assignmentIds);

        const sortedAssignments = [...((lecturerAssignments ?? []) as LecturerAssignmentRow[])].sort((a, b) =>
          String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""))
        );
        const nameByAssignment = new Map<string, string>();
        for (const row of sortedAssignments) {
          nameByAssignment.set(row.id, firstRelation(row.lecturers)?.full_name ?? "Not Assigned");
        }
        for (const row of lecturerCourseRows ?? []) {
          if (!lecturerMap.has(row.course_id)) {
            lecturerMap.set(row.course_id, nameByAssignment.get(row.assignment_id) ?? "Not Assigned");
          }
        }
      }

      const mappedCourses: RegisteredCourse[] = (courseRows ?? []).map((row) => ({
        id: row.id,
        code: row.code,
        title: row.title,
        unit: Number(row.unit ?? 0),
        lecturer: lecturerMap.get(row.id) ?? "Not Assigned",
      }));
      setRegisteredCourses(mappedCourses);
      setLoading(false);
    };

    load();

    const now = new Date();
    setPrintDate(
      now.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "numeric",
        year: "numeric",
      })
    );
  }, [router]);

  const totalUnits = useMemo(
    () => registeredCourses.reduce((sum, course) => sum + course.unit, 0),
    [registeredCourses]
  );

  const handlePrint = () => {
    if (registeredCourses.length === 0) {
      alert("No registered courses found for the current session and semester.");
      return;
    }
    window.print();
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8 print:p-0">
      <div className="max-w-5xl mx-auto space-y-4 print:space-y-0">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/student/course-registration"
            className="inline-flex items-center gap-2 border border-black bg-black text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-800 active:bg-white active:text-black transition"
          >
            <FaArrowLeft className="text-xs" />
            Back to Course Registration
          </Link>

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition"
          >
            Print
          </button>
        </div>

        <div className="border border-black rounded-xl p-4 md:p-6 print:border-none print:rounded-none print:p-2">
          <div className="grid grid-cols-[90px_1fr_90px] md:grid-cols-[110px_1fr_110px] items-center gap-3 border-b border-black pb-3">
            <div className="flex justify-center">
              <div className="h-20 w-20 md:h-24 md:w-24 border border-black rounded-md flex items-center justify-center text-center text-[10px] font-semibold px-1 leading-tight">
                MIU LOGO
              </div>
            </div>

            <div className="text-center px-1">
              <h1 className="text-sm md:text-lg font-bold text-black leading-tight">
                MEWAR INTERNATIONAL UNIVERSITY
              </h1>
              <p className="text-xs md:text-sm font-semibold mt-1 text-black">COURSE REGISTRATION FORM</p>
              <p className="text-[10px] md:text-xs text-black mt-1">
                {registrationMeta.session} Academic Session • {registrationMeta.semester}
              </p>
            </div>

            <div className="flex justify-center">
              <div className="h-24 w-20 md:h-28 md:w-24 border border-black rounded-md overflow-hidden bg-white flex items-center justify-center">
                {student?.passportDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={student.passportDataUrl}
                    alt="Student passport"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] text-center px-1 text-gray-500 leading-tight">Student Photo</span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2 mt-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Full Name:</span>{" "}
                <span className="font-medium text-black">{student?.fullName ?? "—"}</span>
              </div>
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Matric No:</span>{" "}
                <span className="font-medium text-black">{student?.matric ?? "—"}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Faculty:</span>{" "}
                <span className="font-medium text-black">{student?.faculty ?? "—"}</span>
              </div>
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Department:</span>{" "}
                <span className="font-medium text-black">{student?.department ?? "—"}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Level:</span>{" "}
                <span className="font-medium text-black">{student?.level ?? "—"}</span>
              </div>
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Date:</span>{" "}
                <span className="font-medium text-black">{printDate}</span>
              </div>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            {loading ? (
              <div className="border border-gray-400 rounded-md px-3 py-6 text-center text-sm text-gray-600">
                Loading registered courses...
              </div>
            ) : registeredCourses.length === 0 ? (
              <div className="border border-gray-400 rounded-md px-3 py-6 text-center text-sm text-gray-600">
                No courses selected yet. Go back and register at least one course.
              </div>
            ) : (
              <table className="w-full border border-black text-xs md:text-sm">
                <thead>
                  <tr className="bg-black text-white">
                    <th className="border border-black px-2 py-2 text-left">S/N</th>
                    <th className="border border-black px-2 py-2 text-left">Course Code</th>
                    <th className="border border-black px-2 py-2 text-left">Course Title</th>
                    <th className="border border-black px-2 py-2 text-left">Lecturer</th>
                    <th className="border border-black px-2 py-2 text-center">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {registeredCourses.map((course, index) => (
                    <tr key={course.id}>
                      <td className="border border-black px-2 py-2 text-gray-900">{index + 1}</td>
                      <td className="border border-black px-2 py-2 font-medium text-gray-900">{course.code}</td>
                      <td className="border border-black px-2 py-2 text-gray-900">{course.title}</td>
                      <td className="border border-black px-2 py-2 text-gray-900">{course.lecturer}</td>
                      <td className="border border-black px-2 py-2 text-center text-gray-900">{course.unit}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={4} className="border border-black px-2 py-2 font-semibold text-right text-gray-900">
                      Total Units
                    </td>
                    <td className="border border-black px-2 py-2 text-center font-bold text-gray-900">{totalUnits}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>

          <div className="grid grid-cols-3 gap-6 md:gap-8 mt-8 text-sm">
            <div>
              <div className="border-b-2 border-gray-500 h-8" />
              <p className="mt-1 text-center text-gray-800 font-medium">Student Signature</p>
            </div>
            <div>
              <div className="border-b-2 border-gray-500 h-8" />
              <p className="mt-1 text-center text-gray-800 font-medium">Level Adviser</p>
            </div>
            <div>
              <div className="border-b-2 border-gray-500 h-8" />
              <p className="mt-1 text-center text-gray-800 font-medium">HOD</p>
            </div>
          </div>
        </div>
      </div>

      <style global jsx>{`
        @media print {
          .no-print {
            display: none !important;
          }

          html,
          body {
            background: white !important;
          }

          body {
            margin: 0;
            padding: 0;
          }

          @page {
            size: A4;
            margin: 12mm;
          }
        }
      `}</style>
    </main>
  );
}
