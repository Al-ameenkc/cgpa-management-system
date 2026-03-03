"use client";

import Link from "next/link";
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

type ResultCourse = {
  id: number;
  code: string;
  title: string;
  unit: number;
  ca: number;
  exam: number;
};

type GradeRow = ResultCourse & {
  total: number;
  grade: string;
  point: number;
  qualityPoint: number;
};

type MetricKey = "ca" | "exam" | "total";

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

// Demo data (replace with backend later)
const resultData: ResultCourse[] = [
  { id: 1, code: "SEN402", title: "Software Engineering Economics", unit: 2, ca: 26, exam: 52 },
  { id: 2, code: "SEN406", title: "Open Source Software Dev. & Application", unit: 2, ca: 22, exam: 41 },
  { id: 3, code: "SEN408", title: "Distributed, Parallel & Cloud Computing", unit: 2, ca: 24, exam: 38 },
  { id: 4, code: "SEN410", title: "Software Architecture and Design", unit: 2, ca: 18, exam: 34 },
  { id: 5, code: "EEP412", title: "Business Creation and Growth", unit: 2, ca: 20, exam: 36 },
  { id: 6, code: "SEN414", title: "Human Computer Interaction", unit: 2, ca: 25, exam: 40 },
  { id: 7, code: "SEN422", title: "Special Topics in Software Engineering", unit: 2, ca: 19, exam: 33 },
  { id: 8, code: "SEN416", title: "Game Design and Development", unit: 2, ca: 21, exam: 39 },
  { id: 9, code: "SEN499", title: "Final Year Student Project", unit: 6, ca: 27, exam: 58 },
];

export default function StudentAnalyticsPage() {
  const [session, setSession] = useState("2025/2026");
  const [semester, setSemester] = useState("2nd Semester");
  const [isMobile, setIsMobile] = useState(false);
  const [activeMetric, setActiveMetric] = useState<MetricKey>("total");

  useEffect(() => {
    const checkScreen = () => setIsMobile(window.innerWidth < 640);
    checkScreen();
    window.addEventListener("resize", checkScreen);
    return () => window.removeEventListener("resize", checkScreen);
  }, []);

  const gradedRows: GradeRow[] = useMemo(() => {
    return resultData.map((course) => {
      const total = course.ca + course.exam;
      const { grade, point } = getGrade(total);

      return {
        ...course,
        total,
        grade,
        point,
        qualityPoint: point * course.unit,
      };
    });
  }, []);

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

  const rawGradeDistribution = ["A", "B", "C", "D", "E", "F"].map((grade) => ({
    name: grade,
    value: gradedRows.filter((row) => row.grade === grade).length,
  }));

  const gradeDistribution = rawGradeDistribution
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

  const classPositionData = gradedRows.map((row) => {
    const classSize = 42; // demo
    const rank = Math.max(1, Math.min(classSize, Math.floor((100 - row.total) / 4) + 1));
    const percentile = Math.round(((classSize - rank + 1) / classSize) * 100);

    return {
      code: row.code,
      total: row.total,
      classSize,
      rank,
      percentile,
    };
  });

  const weakCourses = gradedRows.filter((row) => row.total < 50);
  const lowExamCourses = gradedRows.filter((row) => row.exam < 35);
  const lowCaCourses = gradedRows.filter((row) => row.ca < 20);
  const manyBandC = gradedRows.filter((row) => row.grade === "B" || row.grade === "C").length >= 4;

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
  } else if (manyBandC) {
    performanceSuggestion =
      "You are doing okay, but there is room to move from B/C grades to A. Focus more on deeper reading and tutorials in core courses.";
  }

  const metricConfig: Record<
    MetricKey,
    { label: string; max: number; key: MetricKey; description: string }
  > = {
    ca: {
      label: "CA",
      max: 30,
      key: "ca",
      description: "Continuous Assessment scores (over 30)",
    },
    exam: {
      label: "Exam",
      max: 70,
      key: "exam",
      description: "Exam scores (over 70)",
    },
    total: {
      label: "Total",
      max: 100,
      key: "total",
      description: "Total scores (CA + Exam, over 100)",
    },
  };

  const currentMetric = metricConfig[activeMetric];

  const pieShadePalette = ["#000000", "#2b2b2b", "#555555", "#7a7a7a", "#a0a0a0", "#c7c7c7"];

  const gradeTextColorMap: Record<string, string> = {
    A: "#16a34a",
    B: "#65a30d",
    C: "#eab308",
    D: "#ca8a04",
    E: "#f97316",
    F: "#dc2626",
  };

  const renderPieGradeLabel = (props: any) => {
    const { cx, cy, midAngle, innerRadius, outerRadius, name } = props;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill={gradeTextColorMap[name] || "#111827"}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={12}
        fontWeight={700}
      >
        {name}
      </text>
    );
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Student Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Performance Analytics
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                Visual breakdown of your CA, Exam, Total scores, grades, and class position.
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

        {/* Filters */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black mb-4">Analytics Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CustomDropdown
              label="Session"
              value={session}
              onChange={setSession}
              options={["2025/2026", "2024/2025", "2023/2024"]}
            />
            <CustomDropdown
              label="Semester"
              value={semester}
              onChange={setSemester}
              options={["2nd Semester", "1st Semester"]}
            />
          </div>
        </div>

        {/* Performance Insight */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black">Performance Insight</h2>
          <p className="text-sm text-gray-800 mt-2">{performanceSuggestion}</p>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Courses Below 50</p>
              <p className="text-base font-semibold text-black mt-1">{weakCourses.length}</p>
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

        {/* Line/Area Chart with metric switch */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-black">Score Trend by Course</h2>
              <p className="text-xs text-gray-600 mt-1">{currentMetric.description}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["ca", "exam", "total"] as const).map((metric) => {
                const active = activeMetric === metric;
                const label = metric === "ca" ? "CA" : metric === "exam" ? "Exam" : "Total";

                return (
                  <button
                    key={metric}
                    type="button"
                    onClick={() => setActiveMetric(metric)}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition ${
                      active
                        ? "bg-black text-white border-black"
                        : "bg-white text-black border-gray-300 hover:border-black"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`${isMobile ? "h-[330px]" : "h-80"} w-full mt-3`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={lineChartData}
                margin={{
                  top: 10,
                  right: 10,
                  left: isMobile ? -8 : 0,
                  bottom: isMobile ? 45 : 10,
                }}
              >
                <defs>
                  <linearGradient id="blackFade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#000000" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#000000" stopOpacity={0.02} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="code"
                  interval={0}
                  tick={{ fontSize: 10 }}
                  angle={isMobile ? -35 : 0}
                  textAnchor={isMobile ? "end" : "middle"}
                  height={isMobile ? 55 : 30}
                />
                <YAxis
                  domain={[0, currentMetric.max]}
                  tick={{ fontSize: 10 }}
                  width={isMobile ? 28 : 34}
                />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey={currentMetric.key}
                  stroke="none"
                  fill="url(#blackFade)"
                />
                <Line
                  type="monotone"
                  dataKey={currentMetric.key}
                  name={currentMetric.label}
                  stroke="#000000"
                  strokeWidth={2.5}
                  dot={{ r: 2, fill: "#000000" }}
                  activeDot={{ r: 4, fill: "#000000" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Horizontal bar + Pie chart */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Horizontal bar */}
          <div className="border border-gray-300 rounded-xl p-4 md:p-5">
            <h2 className="text-lg font-semibold text-black">Total Score by Course</h2>
            <p className="text-xs text-gray-600 mt-1">Horizontal comparison (0–100 scale)</p>

            <div className="h-[420px] w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={horizontalBarData}
                  layout="vertical"
                  margin={{
                    top: 5,
                    right: 10,
                    left: isMobile ? 0 : 20,
                    bottom: 5,
                  }}
                  barSize={18}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="code" width={70} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#000000" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pie chart */}
          <div className="border border-gray-300 rounded-xl p-4 md:p-5">
            <h2 className="text-lg font-semibold text-black">Grade Distribution</h2>
            <p className="text-xs text-gray-600 mt-1">Only grades you scored this semester</p>

            <div className="h-[420px] w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gradeDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    outerRadius={isMobile ? 90 : 110}
                    labelLine={false}
                    label={renderPieGradeLabel}
                    stroke="none"
                  >
                    {gradeDistribution.map((entry, index) => (
                      <Cell
                        key={`${entry.name}-${index}`}
                        fill={pieShadePalette[index] || "#d4d4d4"}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    labelFormatter={(label) => `Grade ${label}`}
                    formatter={(value) => {
                      const count = Number(value) || 0;
                      return `${count} ${count === 1 ? "course" : "courses"} (${count} ${String(
                        (gradeDistribution.find((g) => g.value === count) || {}).name || ""
                      )}${count > 1 ? "'s" : ""})`;
                    }}
                  />

                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    formatter={(value) => {
                      const grade = String(value);
                      const count =
                        gradeDistribution.find((g) => g.name === grade)?.value ?? 0;
                      return (
                        <span
                          style={{
                            color: gradeTextColorMap[grade] || "#111827",
                            fontWeight: 600,
                          }}
                        >
                          {count} {grade}
                          {count > 1 ? "'s" : ""}
                        </span>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Class position analytics */}
        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Class Position Analytics</h2>
            <p className="text-xs text-gray-300 mt-1">
              Demo ranking now — this becomes real after backend integration
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold text-center">Your Total</th>
                  <th className="px-4 py-3 font-semibold text-center">Class Size</th>
                  <th className="px-4 py-3 font-semibold text-center">Position</th>
                  <th className="px-4 py-3 font-semibold text-center">Percentile</th>
                </tr>
              </thead>
              <tbody>
                {classPositionData.map((row) => (
                  <tr key={row.code} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm text-gray-900">{row.code}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.total}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.classSize}</td>
                    <td className="px-4 py-3 text-sm text-center font-medium text-gray-900">
                      {row.rank}
                    </td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">
                      Top {row.percentile}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom navigation */}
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