"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaCheck, FaChevronDown } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type Faculty = { id: string; name: string; departments: { id: string; name: string }[] };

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

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

function CustomDropdown({
  label,
  value,
  options,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const display = value || placeholder || "Select";

  return (
    <div className="relative" ref={ref}>
      <label className="block text-sm font-medium text-black mb-1.5">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between rounded-xl border border-gray-300 bg-white px-3 py-3 text-black shadow-sm hover:border-black focus:outline-none focus:ring-2 focus:ring-black/10"
      >
        <span className={`text-sm ${value ? "text-black" : "text-gray-500"}`}>{display}</span>
        <FaChevronDown className={`text-xs text-gray-500 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-full rounded-xl border border-gray-300 bg-white shadow-lg overflow-hidden">
          {options.length === 0 ? (
            <div className="px-3 py-3 text-sm text-gray-600">No options</div>
          ) : (
            options.map((opt) => {
              const selected = opt === value;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm text-left transition ${
                    selected ? "bg-black text-white" : "bg-white text-black hover:bg-gray-100"
                  }`}
                >
                  <span>{opt}</span>
                  {selected && <FaCheck className="text-xs" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminStudentSearchPage() {
  const [structure, setStructure] = useState<Faculty[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");

  // filters
  const [faculty, setFaculty] = useState("All Faculties");
  const [department, setDepartment] = useState("All Departments");
  const [level, setLevel] = useState("All Levels");
  const [loginAccess, setLoginAccess] = useState("All"); // All/Enabled/Disabled
  const [courseRegAccess, setCourseRegAccess] = useState("All"); // All/Enabled/Disabled

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data: facultyRows } = await supabase
        .from("faculties")
        .select("id, name")
        .order("name", { ascending: true });
      const { data: deptRows } = await supabase
        .from("departments")
        .select("id, name, faculty_id")
        .order("name", { ascending: true });

      const deptMap = new Map<string, { id: string; name: string }[]>();
      for (const d of deptRows ?? []) {
        const list = deptMap.get(d.faculty_id) ?? [];
        list.push({ id: d.id, name: d.name });
        deptMap.set(d.faculty_id, list);
      }

      const facs: Faculty[] = (facultyRows ?? []).map((f) => ({
        id: f.id,
        name: f.name,
        departments: deptMap.get(f.id) ?? [],
      }));
      setStructure(facs);

      const { data: studentRows } = await supabase
        .from("students")
        .select(
          "id, full_name, matric, dob, level, passport_url, is_login_enabled, is_course_reg_enabled, created_at, faculties(name), departments(name)"
        )
        .order("created_at", { ascending: false });

      const mapped: Student[] = (studentRows ?? []).map((s: any) => ({
        id: s.id,
        fullName: s.full_name,
        matric: s.matric,
        dob: s.dob,
        faculty: s.faculties?.name ?? "",
        department: s.departments?.name ?? "",
        level: s.level,
        passportDataUrl: s.passport_url ?? undefined,
        isLoginEnabled: Boolean(s.is_login_enabled),
        isCourseRegEnabled: Boolean(s.is_course_reg_enabled),
        createdAt: s.created_at,
      }));
      setStudents(mapped);
      setLoading(false);
    };

    load();
  }, []);

  const facultyOptions = useMemo(() => {
    return ["All Faculties", ...structure.map((f) => f.name)];
  }, [structure]);

  const departmentOptions = useMemo(() => {
    if (faculty === "All Faculties") {
      const all = new Set<string>();
      structure.forEach((f) => f.departments.forEach((d) => all.add(d.name)));
      return ["All Departments", ...Array.from(all).sort()];
    }
    const fac = structure.find((f) => f.name === faculty);
    return ["All Departments", ...((fac?.departments ?? []).map((d) => d.name))];
  }, [structure, faculty]);

  useEffect(() => {
    if (!departmentOptions.includes(department)) setDepartment("All Departments");
  }, [departmentOptions, department]);

  const levelOptions = useMemo(() => ["All Levels", "100", "200", "300", "400"], []);
  const accessOptions = useMemo(() => ["All", "Enabled", "Disabled"], []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();

    return students.filter((s) => {
      if (query) {
        const match =
          s.fullName.toLowerCase().includes(query) || s.matric.toLowerCase().includes(query);
        if (!match) return false;
      }

      if (faculty !== "All Faculties" && s.faculty !== faculty) return false;
      if (department !== "All Departments" && s.department !== department) return false;
      if (level !== "All Levels" && s.level !== level) return false;

      if (loginAccess === "Enabled" && !s.isLoginEnabled) return false;
      if (loginAccess === "Disabled" && s.isLoginEnabled) return false;

      if (courseRegAccess === "Enabled" && !s.isCourseRegEnabled) return false;
      if (courseRegAccess === "Disabled" && s.isCourseRegEnabled) return false;

      return true;
    });
  }, [students, q, faculty, department, level, loginAccess, courseRegAccess]);

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Search Students</h1>
              <p className="text-sm text-gray-200 mt-2">
                Search by name/matric and filter by faculty, department, level and access.
              </p>
            </div>

            <Link
              href="/admin/students"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Students
            </Link>
          </div>
        </div>

        {/* Search + filters */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <div className="grid grid-cols-1 xl:grid-cols-6 gap-4">
            <div className="xl:col-span-2">
              <label className="block text-sm font-medium text-black mb-1.5">Search</label>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name or matric..."
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <CustomDropdown label="Faculty" value={faculty} options={facultyOptions} onChange={setFaculty} />
            <CustomDropdown label="Department" value={department} options={departmentOptions} onChange={setDepartment} />
            <CustomDropdown label="Level" value={level} options={levelOptions} onChange={setLevel} />
            <CustomDropdown label="Login Access" value={loginAccess} options={accessOptions} onChange={setLoginAccess} />

            <div className="xl:col-span-2">
              <CustomDropdown
                label="Course Reg Access"
                value={courseRegAccess}
                options={accessOptions}
                onChange={setCourseRegAccess}
              />
            </div>

            <div className="xl:col-span-4 flex items-end justify-between gap-3">
              <div className="text-sm text-gray-700">
                Showing <span className="font-semibold text-black">{loading ? 0 : filtered.length}</span> of{" "}
                <span className="font-semibold text-black">{students.length}</span>
              </div>

              <Link href="/admin/students/add" className={buttonClass}>
                Add Student
              </Link>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="border border-gray-300 rounded-2xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Results</h2>
            <p className="text-xs text-gray-300 mt-1">Click student name to open profile.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Matric</th>
                  <th className="px-4 py-3 font-semibold">Faculty</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold text-center">Level</th>
                  <th className="px-4 py-3 font-semibold text-center">Login</th>
                  <th className="px-4 py-3 font-semibold text-center">Course Reg</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm">
                      <Link
                        href={`/admin/students/${encodeURIComponent(s.matric)}`}
                        className="font-semibold text-black hover:underline"
                      >
                        {s.fullName}
                      </Link>
                      <p className="text-xs text-gray-500 mt-0.5">Open profile</p>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{s.matric}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{s.faculty}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{s.department}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{s.level}</td>

                    <td className="px-4 py-3 text-sm text-center">
                      <span
                        className={`px-2 py-1 rounded-md text-xs border ${
                          s.isLoginEnabled
                            ? "border-gray-300 text-black bg-white"
                            : "border-gray-300 text-gray-500 bg-gray-50"
                        }`}
                      >
                        {s.isLoginEnabled ? "Enabled" : "Disabled"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-sm text-center">
                      <span
                        className={`px-2 py-1 rounded-md text-xs border ${
                          s.isCourseRegEnabled
                            ? "border-gray-300 text-black bg-white"
                            : "border-gray-300 text-gray-500 bg-gray-50"
                        }`}
                      >
                        {s.isCourseRegEnabled ? "Enabled" : "Disabled"}
                      </span>
                    </td>
                  </tr>
                ))}

                {loading && (
                  <tr className="border-t border-gray-200">
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-600">
                      Loading students...
                    </td>
                  </tr>
                )}

                {!loading && filtered.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-600">
                      No students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-gray-200 flex justify-end gap-3">
            <Link href="/admin/dashboard" className={buttonClass}>
              Done
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}