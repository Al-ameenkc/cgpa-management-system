"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaChevronDown, FaCheck } from "react-icons/fa";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { supabase } from "@/lib/supabase";

type SessionOption = { id: string; name: string };
type MetricKey = "ca" | "exam" | "total";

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
  code: string;
  title: string;
  unit: number;
  ca: number;
  exam: number;
  total: number;
};

type GradeRow = ResultCourse & {
  grade: string;
  point: number;
  qualityPoint: number;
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
        <span className="text-sm">{value || "Select"}</span>
        <FaChevronDown className={`text-xs text-gray-500 transition ${open ? "rotate-180" : ""}`} />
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

export default function StudentAnalyticsPage() {
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);
  const [activeMetric, setActiveMetric] = useState<MetricKey>("total");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [sessionOptions, setSessionOptions] = useState<SessionOption[]>([]);
  const [session, setSession] = useState("");
  const [semester, setSemester] = useState("2nd Semester");
  const [resultData, setResultData] = useState<ResultCourse[]>([]);

  const selectedSessionId = useMemo(
    () => sessionOptions.find((s) => s.name === session)?.id ?? "",
    [sessionOptions, session]
  );

  useEffect(() => {
    const checkScreen = () => setIsMobile(window.innerWidth < 640);
    checkScreen();
    window.addEventListener("resize", checkScreen);
    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  useEffect(() => {
    const loadMeta = async () => {
      setLoading(true);
      setError("");
      const rawProfile = localStorage.getItem("studentProfile");
      if (!rawProfile) {
        router.push("/student-login");
        return;
      }

      let parsed: { matric?: string } | null = null;
      try {
        parsed = JSON.parse(rawProfile) as { matric?: string };
      } catch {
        router.push("/student-login");
        return;
      }

      const { data: studentRow } = await supabase
        .from("students")
        .select("id, full_name, matric, level, faculties(name), departments(name)")
        .ilike("matric", parsed?.matric ?? "")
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
      const mappedSessions = (sessions ?? []).map((s) => ({ id: s.id, name: s.name }));
      setSessionOptions(mappedSessions);

      const defaultSession = mappedSessions.find((s) => s.id === settings?.current_session_id) ?? mappedSessions[0];
      if (defaultSession) setSession(defaultSession.name);
      if (settings?.current_semester) setSemester(settings.current_semester);
      setLoading(false);
    };

    loadMeta();
  }, [router]);

  useEffect(() => {
    const loadResults = async () => {
      if (!student?.id || !selectedSessionId || !semester) return;
      setLoading(true);

      const { data: rows } = await supabase
        .from("course_result_rows")
        .select("id, ca, exam, total, course_results!inner(session_id, semester, courses(code, title, unit))")
        .eq("student_id", student.id)
        .eq("course_results.session_id", selectedSessionId)
        .eq("course_results.semester", semester)
        .eq("course_results.status", "submitted")
        .order("created_at", { ascending: true });

      const mapped: ResultCourse[] = (rows ?? []).map((r) => {
        const result = r as {
          id: string;
          ca: number;
          exam: number;
          total: number;
          course_results:
            | { courses: { code: string; title: string; unit: number }[] | { code: string; title: string; unit: number } | null }[]
            | { courses: { code: string; title: string; unit: number }[] | { code: string; title: string; unit: number } | null }
            | null;
        };
        const courseResult = firstRelation(result.course_results);
        const course = firstRelation(courseResult?.courses);
        return {
          id: result.id,
          code: course?.code ?? "N/A",
          title: course?.title ?? "Untitled Course",
          unit: Number(course?.unit ?? 0),
          ca: Number(result.ca ?? 0),
          exam: Number(result.exam ?? 0),
          total: Number(result.total ?? 0),
        };
      });

      setResultData(mapped);
      setLoading(false);
    };

    loadResults();
  }, [student?.id, selectedSessionId, semester]);

  const gradedRows: GradeRow[] = useMemo(
    () =>
      resultData.map((course) => {
        const { grade, point } = getGrade(course.total);
        return {
          ...course,
          grade,
          point,
          qualityPoint: point * course.unit,
        };
      }),
    [resultData]
  );

  const lineChartData = gradedRows.map((row) => ({
    code: row.code,
    ca: row.ca,
    exam: row.exam,
    total: row.total,
  }));

  const horizontalBarData = gradedRows.map((row) => ({
    code: row.code,
    total: row.total,
  }));

  const gradeDistribution = ["A", "B", "C", "D", "E", "F"]
    .map((grade) => ({ name: grade, value: gradedRows.filter((row) => row.grade === grade).length }))
    .filter((x) => x.value > 0);

  const weakCourses = gradedRows.filter((row) => row.total < 50);
  const lowExamCourses = gradedRows.filter((row) => row.exam < 35);
  const lowCaCourses = gradedRows.filter((row) => row.ca < 20);

  let performanceSuggestion =
    "Strong performance this semester. Keep your revision pattern consistent and continue practicing past questions.";
  if (weakCourses.length >= 2) {
    performanceSuggestion =
      "You should focus more on tutorials and problem-solving practice. Multiple low totals suggest you need more guided revision weekly.";
  } else if (lowExamCourses.length >= 3) {
    performanceSuggestion =
      "Your exam scores are weaker than your CA in several courses. Focus on timed practice, past questions, and exam strategy.";
  } else if (lowCaCourses.length >= 3) {
    performanceSuggestion =
      "Your CA is weaker in several courses. Focus on attendance, assignments, and continuous assessments early in the semester.";
  }

  const metricConfig: Record<MetricKey, { label: string; max: number; key: MetricKey; description: string }> = {
    ca: { label: "CA", max: 30, key: "ca", description: "Continuous Assessment scores (over 30)" },
    exam: { label: "Exam", max: 70, key: "exam", description: "Exam scores (over 70)" },
    total: { label: "Total", max: 100, key: "total", description: "Total scores (CA + Exam, over 100)" },
  };
  const currentMetric = metricConfig[activeMetric];

  const pieShadePalette = ["#000000", "#2b2b2b", "#555555", "#7a7a7a", "#a0a0a0", "#c7c7c7"];

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Student Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Performance Analytics</h1>
              <p className="text-sm text-gray-200 mt-2">
                {student?.fullName ?? "Student"} • {student?.matric ?? "—"} • {student?.department ?? "—"}
              </p>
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

        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black mb-4">Analytics Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CustomDropdown label="Session" value={session} onChange={setSession} options={sessionOptions.map((s) => s.name)} />
            <CustomDropdown label="Semester" value={semester} onChange={setSemester} options={["1st Semester", "2nd Semester", "Summer"]} />
          </div>
        </div>

        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black">Performance Insight</h2>
          <p className="text-sm text-gray-800 mt-2">{performanceSuggestion}</p>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Uploaded Courses</p>
              <p className="text-base font-semibold text-black mt-1">{gradedRows.length}</p>
            </div>
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Low CA (&lt; 20)</p>
              <p className="text-base font-semibold text-black mt-1">{lowCaCourses.length}</p>
            </div>
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Low Exam (&lt; 35)</p>
              <p className="text-base font-semibold text-black mt-1">{lowExamCourses.length}</p>
            </div>
          </div>
        </div>

        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-black">Score Trend by Course</h2>
              <p className="text-xs text-gray-600 mt-1">{currentMetric.description}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["ca", "exam", "total"] as const).map((metric) => (
                <button
                  key={metric}
                  type="button"
                  onClick={() => setActiveMetric(metric)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition ${
                    activeMetric === metric
                      ? "bg-black text-white border-black"
                      : "bg-white text-black border-gray-300 hover:border-black"
                  }`}
                >
                  {metric === "ca" ? "CA" : metric === "exam" ? "Exam" : "Total"}
                </button>
              ))}
            </div>
          </div>

          <div className={`${isMobile ? "h-[330px]" : "h-80"} w-full mt-3`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={lineChartData} margin={{ top: 10, right: 10, left: isMobile ? -8 : 0, bottom: isMobile ? 45 : 10 }}>
                <defs>
                  <linearGradient id="blackFade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#000000" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#000000" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="code" interval={0} tick={{ fontSize: 10 }} angle={isMobile ? -35 : 0} textAnchor={isMobile ? "end" : "middle"} height={isMobile ? 55 : 30} />
                <YAxis domain={[0, currentMetric.max]} tick={{ fontSize: 10 }} width={isMobile ? 28 : 34} />
                <Tooltip />
                <Area type="monotone" dataKey={currentMetric.key} stroke="none" fill="url(#blackFade)" />
                <Line type="monotone" dataKey={currentMetric.key} name={currentMetric.label} stroke="#000000" strokeWidth={2.5} dot={{ r: 2, fill: "#000000" }} activeDot={{ r: 4, fill: "#000000" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="border border-gray-300 rounded-xl p-4 md:p-5">
            <h2 className="text-lg font-semibold text-black">Total Score by Course</h2>
            <p className="text-xs text-gray-600 mt-1">Horizontal comparison (0–100 scale)</p>
            <div className="h-[420px] w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={horizontalBarData} layout="vertical" margin={{ top: 5, right: 10, left: isMobile ? 0 : 20, bottom: 5 }} barSize={18}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="code" width={70} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#000000" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-gray-300 rounded-xl p-4 md:p-5">
            <h2 className="text-lg font-semibold text-black">Grade Distribution</h2>
            <p className="text-xs text-gray-600 mt-1">Only grades from uploaded results</p>
            <div className="h-[420px] w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={gradeDistribution} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={isMobile ? 90 : 110} labelLine={false} stroke="none">
                    {gradeDistribution.map((entry, index) => (
                      <Cell key={`${entry.name}-${index}`} fill={pieShadePalette[index] || "#d4d4d4"} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {loading && (
          <div className="border border-gray-300 rounded-xl p-4 text-sm text-gray-700">
            Loading analytics...
          </div>
        )}
        {!loading && gradedRows.length === 0 && (
          <div className="border border-gray-300 rounded-xl p-4 text-sm text-gray-700">
            No uploaded results found for this session and semester.
          </div>
        )}
        {error && <div className="border border-red-200 bg-red-50 rounded-xl p-4 text-sm text-red-700">{error}</div>}

        <div className="flex flex-wrap gap-3">
          <Link
            href="/student/results"
            className="px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition"
          >
            View Result Table
          </Link>
          <Link
            href="/student/dashboard"
            className="px-4 py-2 rounded-lg border border-black bg-white text-black text-sm hover:bg-gray-100 active:bg-black active:text-white transition"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
