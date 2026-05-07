"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaChevronDown, FaCheck } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type SessionOption = {
  id: string;
  name: string;
};

type StudentProfile = {
  id: string;
  fullName: string;
  matric: string;
  faculty: string;
  department: string;
  level: string;
};

type ResultCourse = {
  id: string;
  courseId: string;
  code: string;
  title: string;
  unit: number;
  ca: number | null;
  exam: number | null;
  total: number | null;
};

type GradeRow = ResultCourse & {
  grade: string | "Pending";
  point: number | null;
  qualityPoint: number | null;
  resultUploaded: boolean;
};

function firstRelation<T>(value: T[] | T | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function getGrade(total: number) {
  if (total >= 70) return { grade: "A", point: 5 };
  if (total >= 60) return { grade: "B", point: 4 };
  if (total >= 50) return { grade: "C", point: 3 };
  if (total >= 45) return { grade: "D", point: 2 };
  if (total >= 40) return { grade: "E", point: 1 };
  return { grade: "F", point: 0 };
}

function CustomDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-sm font-medium text-black mb-1.5">{label}</label>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between rounded-xl border border-gray-300 bg-white px-3 py-3 text-black shadow-sm hover:border-black focus:outline-none focus:ring-2 focus:ring-black/10"
      >
        <span className="text-sm">{value}</span>
        <FaChevronDown
          className={`text-xs text-gray-500 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute z-20 mt-2 w-full rounded-xl border border-gray-300 bg-white shadow-lg overflow-hidden">
          {options.map((option) => {
            const selected = option === value;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm text-left transition ${
                  selected ? "bg-black text-white" : "bg-white text-black hover:bg-gray-100"
                }`}
              >
                <span>{option}</span>
                {selected && <FaCheck className="text-xs" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function StudentResultsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadingRows, setLoadingRows] = useState(true);
  const [error, setError] = useState("");

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [sessionOptions, setSessionOptions] = useState<SessionOption[]>([]);
  const [session, setSession] = useState("");
  const [semester, setSemester] = useState("2nd Semester");
  const [resultCourses, setResultCourses] = useState<ResultCourse[]>([]);

  const selectedSessionId = useMemo(
    () => sessionOptions.find((s) => s.name === session)?.id ?? "",
    [sessionOptions, session]
  );

  useEffect(() => {
    const loadMeta = async () => {
      setLoading(true);
      setError("");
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
        .select("id, full_name, matric, level, faculties(name), departments(name)")
        .ilike("matric", parsedProfile?.matric ?? "")
        .maybeSingle();
      if (!studentRow) {
        setError("Unable to load your student profile.");
        setLoading(false);
        return;
      }

      setStudent({
        id: studentRow.id,
        fullName: studentRow.full_name,
        matric: studentRow.matric,
        level: studentRow.level,
        faculty: firstRelation((studentRow as { faculties: { name: string }[] | { name: string } | null }).faculties)?.name ?? "",
        department:
          firstRelation((studentRow as { departments: { name: string }[] | { name: string } | null }).departments)?.name ?? "",
      });

      const [{ data: sessions }, { data: settings }] = await Promise.all([
        supabase.from("academic_sessions").select("id, name").order("name", { ascending: false }),
        supabase
          .from("system_settings")
          .select("current_session_id, current_semester")
          .eq("id", 1)
          .maybeSingle(),
      ]);

      const mappedSessions: SessionOption[] = (sessions ?? []).map((s) => ({ id: s.id, name: s.name }));
      setSessionOptions(mappedSessions);

      const defaultSession =
        mappedSessions.find((s) => s.id === settings?.current_session_id) ?? mappedSessions[0] ?? null;
      if (defaultSession) setSession(defaultSession.name);
      if (settings?.current_semester) setSemester(settings.current_semester);
      setLoading(false);
    };

    loadMeta();
  }, [router]);

  useEffect(() => {
    const loadRows = async () => {
      if (!student?.id || !selectedSessionId || !semester) return;
      setLoadingRows(true);

      const { data: registrations } = await supabase
        .from("course_registrations")
        .select("id, course_id, courses(code, title, unit)")
        .eq("student_id", student.id)
        .eq("session_id", selectedSessionId)
        .eq("semester", semester)
        .order("created_at", { ascending: true });

      const { data: resultRows } = await supabase
        .from("course_result_rows")
        .select("ca, exam, total, course_results!inner(course_id, session_id, semester)")
        .eq("student_id", student.id)
        .eq("course_results.session_id", selectedSessionId)
        .eq("course_results.semester", semester)
        .eq("course_results.status", "submitted");

      const scoreByCourseId = new Map<string, { ca: number; exam: number; total: number }>();
      for (const row of (resultRows ?? []) as Array<{
        ca: number;
        exam: number;
        total: number;
        course_results: { course_id: string }[] | { course_id: string } | null;
      }>) {
        const courseResult = firstRelation(row.course_results);
        if (!courseResult?.course_id) continue;
        scoreByCourseId.set(courseResult.course_id, {
          ca: Number(row.ca ?? 0),
          exam: Number(row.exam ?? 0),
          total: Number(row.total ?? 0),
        });
      }

      const mergedRows: ResultCourse[] = (registrations ?? []).map((row) => {
        const score = scoreByCourseId.get(row.course_id);
        const courseInfo = firstRelation(row.courses as { code: string; title: string; unit: number }[] | { code: string; title: string; unit: number } | null);
        return {
          id: row.id,
          courseId: row.course_id,
          code: courseInfo?.code ?? "N/A",
          title: courseInfo?.title ?? "Untitled Course",
          unit: Number(courseInfo?.unit ?? 0),
          ca: score?.ca ?? null,
          exam: score?.exam ?? null,
          total: score?.total ?? null,
        };
      });

      setResultCourses(mergedRows);
      setLoadingRows(false);
    };

    loadRows();
  }, [student?.id, selectedSessionId, semester]);

  const gradedRows: GradeRow[] = useMemo(() => {
    return resultCourses.map((course) => {
      if (course.total === null) {
        return {
          ...course,
          grade: "Pending",
          point: null,
          qualityPoint: null,
          resultUploaded: false,
        };
      }
      const { grade, point } = getGrade(course.total);

      return {
        ...course,
        grade,
        point,
        resultUploaded: true,
        qualityPoint: point * course.unit,
      };
    });
  }, [resultCourses]);

  const totals = useMemo(() => {
    const uploadedRows = gradedRows.filter((r) => r.resultUploaded);
    const totalRegisteredUnits = gradedRows.reduce((sum, row) => sum + row.unit, 0);
    const totalUnitsWithResults = uploadedRows.reduce((sum, row) => sum + row.unit, 0);
    const totalQualityPoints = uploadedRows.reduce((sum, row) => sum + Number(row.qualityPoint ?? 0), 0);
    const gpa = totalUnitsWithResults > 0 ? totalQualityPoints / totalUnitsWithResults : 0;

    return {
      totalRegisteredUnits,
      totalUnitsWithResults,
      totalQualityPoints,
      gpa,
      uploadedCourses: uploadedRows.length,
    };
  }, [gradedRows]);

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Student Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Semester Results
              </h1>
              <p className="text-sm text-gray-200 mt-2">View registered courses and uploaded results.</p>
            </div>

            <Link
              href="/student/dashboard"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Student summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Student</p>
            <p className="text-sm font-semibold text-black mt-1">{student?.fullName ?? "—"}</p>
            <p className="text-xs text-gray-600 mt-1">{student?.matric ?? "—"}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Department</p>
            <p className="text-sm font-semibold text-black mt-1">{student?.department ?? "—"}</p>
            <p className="text-xs text-gray-600 mt-1">{student?.level ?? "—"} Level</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Faculty</p>
            <p className="text-sm font-semibold text-black mt-1">{student?.faculty ?? "—"}</p>
            <p className="text-xs text-gray-600 mt-1">MIU</p>
          </div>
        </div>

        {/* Filters */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black mb-4">Result Filters</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CustomDropdown
              label="Session"
              value={session}
              onChange={setSession}
              options={sessionOptions.map((s) => s.name)}
            />
            <CustomDropdown
              label="Semester"
              value={semester}
              onChange={setSemester}
              options={["1st Semester", "2nd Semester", "Summer"]}
            />
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Registered Units</p>
            <p className="text-xl font-bold text-black mt-1">{totals.totalRegisteredUnits}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Uploaded Courses</p>
            <p className="text-xl font-bold text-black mt-1">{totals.uploadedCourses}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Total Points</p>
            <p className="text-xl font-bold text-black mt-1">{totals.totalQualityPoints}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Semester GPA</p>
            <p className="text-xl font-bold text-black mt-1">{totals.gpa.toFixed(2)}</p>
          </div>
        </div>

        {/* Results table */}
        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="font-semibold">Result Details</h2>
              <p className="text-xs text-gray-300">
                {session} • {semester}
              </p>
            </div>

            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-white text-black text-sm border border-white hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
              onClick={() => window.print()}
            >
              Print Result
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">S/N</th>
                  <th className="px-4 py-3 font-semibold">Course Code</th>
                  <th className="px-4 py-3 font-semibold">Course Title</th>
                  <th className="px-4 py-3 font-semibold text-center">Unit</th>
                  <th className="px-4 py-3 font-semibold text-center">CA</th>
                  <th className="px-4 py-3 font-semibold text-center">Exam</th>
                  <th className="px-4 py-3 font-semibold text-center">Total</th>
                  <th className="px-4 py-3 font-semibold text-center">Grade</th>
                  <th className="px-4 py-3 font-semibold text-center">Point</th>
                  <th className="px-4 py-3 font-semibold text-center">Q.P</th>
                </tr>
              </thead>
              <tbody>
                {loading || loadingRows ? (
                  <tr className="border-t border-gray-200">
                    <td colSpan={10} className="px-4 py-10 text-sm text-center text-gray-700">
                      Loading your registered courses and results...
                    </td>
                  </tr>
                ) : gradedRows.map((row, index) => (
                  <tr key={row.id} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm text-gray-900">{index + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{row.code}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{row.title}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.unit}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.ca ?? "Pending"}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.exam ?? "Pending"}</td>
                    <td className="px-4 py-3 text-sm text-center font-medium text-gray-900">
                      {row.total ?? "Pending"}
                    </td>
                    <td className="px-4 py-3 text-sm text-center font-medium text-gray-900">
                      {row.grade}
                    </td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.point ?? "—"}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">
                      {row.qualityPoint ?? "—"}
                    </td>
                  </tr>
                ))}

                <tr className="border-t-2 border-black bg-gray-50">
                  <td colSpan={3} className="px-4 py-3 text-sm font-semibold text-right text-gray-900">
                    Totals
                  </td>
                  <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                    {totals.totalUnitsWithResults}
                  </td>
                  <td className="px-4 py-3 text-sm text-center text-gray-900">—</td>
                  <td className="px-4 py-3 text-sm text-center text-gray-900">—</td>
                  <td className="px-4 py-3 text-sm text-center text-gray-900">—</td>
                  <td className="px-4 py-3 text-sm text-center text-gray-900">—</td>
                  <td className="px-4 py-3 text-sm text-center text-gray-900">—</td>
                  <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                    {totals.totalQualityPoints}
                  </td>
                </tr>
                {!loading && !loadingRows && gradedRows.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-700">
                      No registered courses found for this session and semester.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {error && <div className="border border-red-200 bg-red-50 rounded-xl p-4 text-sm text-red-700">{error}</div>}

        {/* Bottom navigation */}
        <div className="flex flex-wrap gap-3">
          <Link
            href="/student/analytics"
            className="px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition"
          >
            View Analytics
          </Link>

          <Link
            href="/student/dashboard"
            className="px-4 py-2 rounded-lg border border-black bg-white text-black text-sm hover:bg-gray-100 active:bg-black active:text-white transition"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }
        }
      `}</style>
    </main>
  );
}