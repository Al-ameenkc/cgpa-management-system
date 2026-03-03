"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft } from "react-icons/fa";

type Student = {
  matric: string;
  name: string;
  department: string;
  level: string;
};

const studentsMock: Student[] = [
  { matric: "MIUSTD2022532", name: "Al Ameen Mustapha", department: "Software Engineering", level: "400" },
  { matric: "MIUSTD2022407", name: "Chinedu Okafor", department: "Computer Science", level: "400" },
  { matric: "MIUSTD2022460", name: "Grace Emmanuel", department: "Cyber Security", level: "400" },
  { matric: "MIUSTD2022510", name: "Maryam Abdullahi", department: "Software Engineering", level: "400" },
];

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

export default function LecturerStudentsRecordPage() {
  const [query, setQuery] = useState("");
  const [profileName, setProfileName] = useState<string>("Lecturer");

  useEffect(() => {
    const p = localStorage.getItem("lecturerProfile");
    if (p) {
      try {
        const parsed = JSON.parse(p) as { name?: string };
        setProfileName(parsed?.name || "Lecturer");
      } catch {}
    }
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return studentsMock;

    return studentsMock.filter(
      (s) =>
        s.matric.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Lecturer Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Students Record
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                Click a student’s name to view full profile and results.
              </p>
              <p className="text-xs text-gray-300 mt-2">Signed in as: {profileName}</p>
            </div>

            <Link
              href="/lecturer/dashboard"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Search */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-5">
          <h2 className="text-lg font-semibold text-black mb-3">Search Student</h2>

          <div className="flex flex-col md:flex-row gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by matric, name, or department..."
              className="flex-1 rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
            />

            <Link href="/lecturer/students/MIUSTD2022532" className={buttonClass}>
              Open Sample
            </Link>
          </div>

          <p className="text-xs text-gray-600 mt-2">
            Tip: Click a student name to open their full record.
          </p>
        </div>

        {/* Students table */}
        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Students List</h2>
            <p className="text-xs text-gray-300 mt-1">{filtered.length} result(s)</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">Matric No</th>
                  <th className="px-4 py-3 font-semibold">Student Name</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold text-center">Level</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((s) => (
                  <tr key={s.matric} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{s.matric}</td>

                    {/* Click name to view record */}
                    <td className="px-4 py-3 text-sm">
                      <Link
                        href={`/lecturer/students/${s.matric}`}
                        className="font-semibold text-black hover:underline"
                      >
                        {s.name}
                      </Link>
                      <p className="text-xs text-gray-500 mt-0.5">Click to view full record</p>
                    </td>

                    <td className="px-4 py-3 text-sm text-gray-900">{s.department}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{s.level}</td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-600">
                      No student found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick navigation */}
        <div className="flex flex-wrap gap-3">
          <Link href="/lecturer/dashboard" className={buttonClass}>
            Lecturer Dashboard
          </Link>
          <Link href="/lecturer-login" className={buttonClass}>
            Logout
          </Link>
        </div>
      </div>
    </main>
  );
}