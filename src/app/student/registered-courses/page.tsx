"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft } from "react-icons/fa";

type RegisteredCourse = {
  code: string;
  title: string;
  unit: number;
  lecturer: string;
};

export default function RegisteredCoursesPage() {
  const [mounted, setMounted] = useState(false);
  const [studentPhoto, setStudentPhoto] = useState<string | null>(null);
  const [printDate, setPrintDate] = useState("—");
  const [registeredCourses, setRegisteredCourses] = useState<RegisteredCourse[]>([]);
  const [registrationMeta, setRegistrationMeta] = useState<{ session: string; semester: string }>({
    session: "2025/2026",
    semester: "2nd Semester",
  });

  useEffect(() => {
    setMounted(true);

    const photo = localStorage.getItem("studentPassport");
    if (photo) setStudentPhoto(photo);

    const savedCourses = localStorage.getItem("studentRegisteredCourses");
    if (savedCourses) {
      try {
        const parsed = JSON.parse(savedCourses) as RegisteredCourse[];
        if (Array.isArray(parsed)) setRegisteredCourses(parsed);
      } catch {}
    }

    const savedMeta = localStorage.getItem("studentRegistrationMeta");
    if (savedMeta) {
      try {
        const parsed = JSON.parse(savedMeta) as { session: string; semester: string };
        if (parsed?.session && parsed?.semester) setRegistrationMeta(parsed);
      } catch {}
    }

    const now = new Date();
    setPrintDate(
      now.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "numeric",
        year: "numeric",
      })
    );
  }, []);

  const totalUnits = useMemo(
    () => registeredCourses.reduce((sum, course) => sum + course.unit, 0),
    [registeredCourses]
  );

  const handlePrint = () => {
    if (registeredCourses.length === 0) {
      alert("No registered courses found. Please select and save/submit courses first.");
      return;
    }
    window.print();
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8 print:p-0">
      <div className="max-w-5xl mx-auto space-y-4 print:space-y-0">
        {/* Top action bar */}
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

        {/* Printable form */}
        <div className="border border-black rounded-xl p-4 md:p-6 print:border-none print:rounded-none print:p-2">
          {/* Header row */}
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
              <p className="text-xs md:text-sm font-semibold mt-1 text-black">
                COURSE REGISTRATION FORM
              </p>
              <p className="text-[10px] md:text-xs text-gray-700 mt-1">
                {registrationMeta.session} Academic Session • {registrationMeta.semester}
              </p>
            </div>

            <div className="flex justify-center">
              <div className="h-24 w-20 md:h-28 md:w-24 border border-black rounded-md overflow-hidden bg-white flex items-center justify-center">
                {mounted && studentPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={studentPhoto}
                    alt="Student passport"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] text-center px-1 text-gray-500 leading-tight">
                    Student Photo
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Student details: always 2 columns */}
          <div className="space-y-2 mt-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Full Name:</span>{" "}
                <span className="font-medium text-black">Al Ameen Mustapha</span>
              </div>
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Matric No:</span>{" "}
                <span className="font-medium text-black">MIUSTD2022532</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Faculty:</span>{" "}
                <span className="font-medium text-black">Computing</span>
              </div>
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Department:</span>{" "}
                <span className="font-medium text-black">Software Engineering</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Level:</span>{" "}
                <span className="font-medium text-black">400</span>
              </div>
              <div className="border border-gray-400 rounded-md px-3 py-2">
                <span className="text-gray-700">Date:</span>{" "}
                <span className="font-medium text-black">{printDate}</span>
              </div>
            </div>
          </div>

          {/* Courses table */}
          <div className="mt-3 overflow-x-auto">
            {registeredCourses.length === 0 ? (
              <div className="border border-gray-400 rounded-md px-3 py-6 text-center text-sm text-gray-600">
                No courses selected yet. Go back and select at least one course.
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
                    <tr key={course.code}>
                      <td className="border border-black px-2 py-2 text-gray-900">{index + 1}</td>
                      <td className="border border-black px-2 py-2 font-medium text-gray-900">{course.code}</td>
                      <td className="border border-black px-2 py-2 text-gray-900">{course.title}</td>
                      <td className="border border-black px-2 py-2 text-gray-900">{course.lecturer}</td>
                      <td className="border border-black px-2 py-2 text-center text-gray-900">{course.unit}</td>
                    </tr>
                  ))}
                  <tr>
                    <td
                        colSpan={4}
                        className="border border-black px-2 py-2 font-semibold text-right text-gray-900"
                        >
                        Total Units
                        </td>
                        <td className="border border-black px-2 py-2 text-center font-bold text-gray-900">
                        {totalUnits}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-3 gap-6 md:gap-8 mt-8 text-sm">
            <div>
              <div className="border-b-2 border-gray-500 h-8" />
              <p className="mt-1 text-center text-gray-800 font-medium">
                Student Signature
              </p>
            </div>
            <div>
              <div className="border-b-2 border-gray-500 h-8" />
              <p className="mt-1 text-center text-gray-800 font-medium">
                Level Adviser
              </p>
            </div>
            <div>
              <div className="border-b-2 border-gray-500 h-8" />
              <p className="mt-1 text-center text-gray-800 font-medium">
                HOD
              </p>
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