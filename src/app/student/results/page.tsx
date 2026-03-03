"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaChevronDown, FaCheck } from "react-icons/fa";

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

export default function StudentResultsPage() {
  const [session, setSession] = useState("2025/2026");
  const [semester, setSemester] = useState("2nd Semester");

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

  const totals = useMemo(() => {
    const totalUnits = gradedRows.reduce((sum, row) => sum + row.unit, 0);
    const totalQualityPoints = gradedRows.reduce((sum, row) => sum + row.qualityPoint, 0);
    const gpa = totalUnits > 0 ? totalQualityPoints / totalUnits : 0;

    // Demo CGPA (replace with cumulative backend data later)
    const cgpa = 4.85;

    return {
      totalUnits,
      totalQualityPoints,
      gpa,
      cgpa,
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
              <p className="text-sm text-gray-200 mt-2">
                View your result table, GPA, CGPA, and printable semester result.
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

        {/* Student summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Student</p>
            <p className="text-sm font-semibold text-black mt-1">Al Ameen Mustapha</p>
            <p className="text-xs text-gray-600 mt-1">MIUSTD2022532</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Department</p>
            <p className="text-sm font-semibold text-black mt-1">Software Engineering</p>
            <p className="text-xs text-gray-600 mt-1">400 Level</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Faculty</p>
            <p className="text-sm font-semibold text-black mt-1">Computing</p>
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

        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Total Units</p>
            <p className="text-xl font-bold text-black mt-1">{totals.totalUnits}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Total Points</p>
            <p className="text-xl font-bold text-black mt-1">{totals.totalQualityPoints}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">Semester GPA</p>
            <p className="text-xl font-bold text-black mt-1">{totals.gpa.toFixed(2)}</p>
          </div>

          <div className="border border-gray-300 rounded-xl p-4">
            <p className="text-xs text-gray-500">CGPA</p>
            <p className="text-xl font-bold text-black mt-1">{totals.cgpa.toFixed(2)}</p>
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
                {gradedRows.map((row, index) => (
                  <tr key={row.id} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm text-gray-900">{index + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{row.code}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{row.title}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.unit}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.ca}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.exam}</td>
                    <td className="px-4 py-3 text-sm text-center font-medium text-gray-900">
                      {row.total}
                    </td>
                    <td className="px-4 py-3 text-sm text-center font-medium text-gray-900">
                      {row.grade}
                    </td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{row.point}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">
                      {row.qualityPoint}
                    </td>
                  </tr>
                ))}

                <tr className="border-t-2 border-black bg-gray-50">
                  <td colSpan={3} className="px-4 py-3 text-sm font-semibold text-right text-gray-900">
                    Totals
                  </td>
                  <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                    {totals.totalUnits}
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
              </tbody>
            </table>
          </div>
        </div>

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