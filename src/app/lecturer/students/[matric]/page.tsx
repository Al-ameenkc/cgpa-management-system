"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft } from "react-icons/fa";

type LecturerProfile = {
  name: string;
  username: string;
};

type StudentProfile = {
  matric: string;
  fullName: string;
  faculty: string;
  department: string;
  level: string;
};

type ResultRow = {
  courseCode: string;
  courseTitle: string;
  unit: number;
  ca: number;
  exam: number;
  total: number;
  grade: string;
  point: number;
  qp: number;
  lecturer: string;
};

type SemesterResult = {
  session: string;
  semester: string;
  gpa: number;
  cgpa: number;
  rows: ResultRow[];
};

// Demo: which courses THIS lecturer can edit
const lecturerEditableCourses = ["SEN402", "SEN410", "SEN499"];

// Demo student profile
const studentProfileMock: StudentProfile = {
  matric: "MIUSTD2022532",
  fullName: "Al Ameen Mustapha",
  faculty: "Computing",
  department: "Software Engineering",
  level: "400",
};

// Demo results
const resultsMock: SemesterResult[] = [
  {
    session: "2025/2026",
    semester: "2nd Semester",
    gpa: 4.72,
    cgpa: 4.85,
    rows: [
      {
        courseCode: "SEN402",
        courseTitle: "Software Engineering Economics",
        unit: 2,
        ca: 26,
        exam: 52,
        total: 78,
        grade: "A",
        point: 5,
        qp: 10,
        lecturer: "Dr. Musa Ibrahim",
      },
      {
        courseCode: "SEN406",
        courseTitle: "Open Source Software Dev. & Application",
        unit: 2,
        ca: 22,
        exam: 41,
        total: 63,
        grade: "B",
        point: 4,
        qp: 8,
        lecturer: "Engr. Fatima Bello",
      },
      {
        courseCode: "SEN410",
        courseTitle: "Software Architecture and Design",
        unit: 2,
        ca: 18,
        exam: 34,
        total: 52,
        grade: "C",
        point: 3,
        qp: 6,
        lecturer: "Dr. Musa Ibrahim",
      },
      {
        courseCode: "EEP412",
        courseTitle: "Business Creation and Growth",
        unit: 2,
        ca: 20,
        exam: 36,
        total: 56,
        grade: "C",
        point: 3,
        qp: 6,
        lecturer: "Mr. Ibrahim Sani",
      },
      {
        courseCode: "SEN499",
        courseTitle: "Final Year Student Project",
        unit: 6,
        ca: 27,
        exam: 58,
        total: 85,
        grade: "A",
        point: 5,
        qp: 30,
        lecturer: "Project Supervisor",
      },
    ],
  },
  {
    session: "2025/2026",
    semester: "1st Semester",
    gpa: 4.90,
    cgpa: 4.78,
    rows: [
      {
        courseCode: "SEN401",
        courseTitle: "Advanced Software Testing",
        unit: 2,
        ca: 25,
        exam: 55,
        total: 80,
        grade: "A",
        point: 5,
        qp: 10,
        lecturer: "Dr. Aisha Lawal",
      },
      {
        courseCode: "SEN403",
        courseTitle: "Software Project Management",
        unit: 2,
        ca: 24,
        exam: 50,
        total: 74,
        grade: "A",
        point: 5,
        qp: 10,
        lecturer: "Dr. Musa Ibrahim",
      },
    ],
  },
];

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

export default function LecturerStudentRecordPage() {
  const params = useParams();
  const matric = String(params.matric ?? "—").toUpperCase();

  const [lecturer, setLecturer] = useState<LecturerProfile | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // local editable state for the currently active semester rows
  const [editableRows, setEditableRows] = useState<ResultRow[]>([]);

  useEffect(() => {
    const p = localStorage.getItem("lecturerProfile");
    if (p) {
      try {
        setLecturer(JSON.parse(p));
      } catch {
        setLecturer(null);
      }
    }
  }, []);

  const student = useMemo(() => {
    // frontend demo: if matric matches, return mock; else still show mock layout
    if (matric === studentProfileMock.matric) return studentProfileMock;
    return { ...studentProfileMock, matric, fullName: "Unknown Student (Demo)" };
  }, [matric]);

  const semesters = resultsMock;

  useEffect(() => {
    // load active semester rows into editable state
    const current = semesters[activeIndex];
    setEditableRows(current?.rows ? JSON.parse(JSON.stringify(current.rows)) : []);
  }, [activeIndex]);

  const canEditCourse = (courseCode: string) => lecturerEditableCourses.includes(courseCode);

  const handleScoreChange = (
    courseCode: string,
    field: "ca" | "exam",
    value: string
  ) => {
    const num = Number(value);
    setEditableRows((prev) =>
      prev.map((r) => {
        if (r.courseCode !== courseCode) return r;
        if (Number.isNaN(num)) return r;

        const updated = { ...r, [field]: Math.max(0, Math.min(100, num)) } as ResultRow;
        const total = updated.ca + updated.exam;

        // demo grading
        const gradePoint =
          total >= 70 ? 5 : total >= 60 ? 4 : total >= 50 ? 3 : total >= 45 ? 2 : total >= 40 ? 1 : 0;
        const gradeLetter =
          total >= 70 ? "A" : total >= 60 ? "B" : total >= 50 ? "C" : total >= 45 ? "D" : total >= 40 ? "E" : "F";

        updated.total = total;
        updated.point = gradePoint;
        updated.grade = gradeLetter;
        updated.qp = gradePoint * updated.unit;

        return updated;
      })
    );
  };

  const saveEditsDemo = () => {
    // For frontend: save edits to localStorage
    const key = `lecturerStudentEdits_${matric}_${semesters[activeIndex].session}_${semesters[activeIndex].semester}`;
    localStorage.setItem(key, JSON.stringify(editableRows));
    alert("Edits saved (frontend demo).");
  };

  const activeSemester = semesters[activeIndex];

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Lecturer Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Student Full Result View
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                View student history. You can edit only your assigned courses.
              </p>
              <p className="text-xs text-gray-300 mt-2">
                Signed in as: {lecturer?.name ?? "Lecturer"} • {lecturer?.username ?? "—"}
              </p>
            </div>

            <Link
              href="/lecturer/students"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Search
            </Link>
          </div>
        </div>

        {/* Student Profile Summary */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black mb-3">Student Profile</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Full Name</p>
              <p className="text-sm font-semibold text-black mt-1">{student.fullName}</p>
            </div>

            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Matric Number</p>
              <p className="text-sm font-semibold text-black mt-1">{student.matric}</p>
            </div>

            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Faculty / Department</p>
              <p className="text-sm font-semibold text-black mt-1">
                {student.faculty} • {student.department}
              </p>
              <p className="text-xs text-gray-600 mt-1">{student.level} Level</p>
            </div>
          </div>
        </div>

        {/* Semester Switch Tabs */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black mb-3">Select Session & Semester</h2>

          <div className="flex flex-wrap gap-2">
            {semesters.map((s, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={`${s.session}-${s.semester}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`px-3 py-2 rounded-lg text-sm border transition ${
                    active
                      ? "bg-black text-white border-black"
                      : "bg-white text-black border-gray-300 hover:border-black"
                  }`}
                >
                  {s.session} • {s.semester}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Session</p>
              <p className="text-sm font-semibold text-black mt-1">{activeSemester.session}</p>
            </div>
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">Semester</p>
              <p className="text-sm font-semibold text-black mt-1">{activeSemester.semester}</p>
            </div>
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">GPA</p>
              <p className="text-sm font-semibold text-black mt-1">{activeSemester.gpa.toFixed(2)}</p>
            </div>
            <div className="border border-gray-300 rounded-lg p-3">
              <p className="text-xs text-gray-500">CGPA</p>
              <p className="text-sm font-semibold text-black mt-1">{activeSemester.cgpa.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Results Table */}
        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3 flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 className="font-semibold">Semester Results</h2>
              <p className="text-xs text-gray-300 mt-1">
                Editable courses: {lecturerEditableCourses.join(", ")}
              </p>
            </div>

            <button type="button" className={buttonClass} onClick={saveEditsDemo}>
              Save Edits (Demo)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Title</th>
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
                {editableRows.map((r) => {
                  const editable = canEditCourse(r.courseCode);

                  return (
                    <tr key={r.courseCode} className="border-t border-gray-200">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {r.courseCode}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">{r.courseTitle}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-900">{r.unit}</td>

                      <td className="px-4 py-3 text-sm text-center">
                        <input
                          value={r.ca}
                          disabled={!editable}
                          onChange={(e) => handleScoreChange(r.courseCode, "ca", e.target.value)}
                          className={`w-20 text-center rounded-lg border px-2 py-2 outline-none ${
                            editable
                              ? "border-gray-300 text-black focus:border-black"
                              : "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                          }`}
                        />
                      </td>

                      <td className="px-4 py-3 text-sm text-center">
                        <input
                          value={r.exam}
                          disabled={!editable}
                          onChange={(e) => handleScoreChange(r.courseCode, "exam", e.target.value)}
                          className={`w-20 text-center rounded-lg border px-2 py-2 outline-none ${
                            editable
                              ? "border-gray-300 text-black focus:border-black"
                              : "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                          }`}
                        />
                      </td>

                      <td className="px-4 py-3 text-sm text-center font-semibold text-black">
                        {r.total}
                      </td>
                      <td className="px-4 py-3 text-sm text-center font-semibold text-black">
                        {r.grade}
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-gray-900">{r.point}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-900">{r.qp}</td>
                    </tr>
                  );
                })}

                {editableRows.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td colSpan={9} className="px-4 py-10 text-center text-sm text-gray-600">
                      No results found for this semester.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-gray-200 flex flex-wrap gap-3 justify-end">
            <Link href="/lecturer/students" className={buttonClass}>
              Back to Students
            </Link>
            <Link href="/lecturer/dashboard" className={buttonClass}>
              Lecturer Dashboard
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}