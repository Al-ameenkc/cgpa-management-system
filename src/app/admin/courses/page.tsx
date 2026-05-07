"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaPlus, FaTrash, FaChevronDown, FaCheck } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type Faculty = { id: string; name: string; departments: { id: string; name: string }[] };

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
  onChange: (value: string) => void;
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
        <div className="absolute z-30 mt-2 w-full rounded-xl border border-gray-300 bg-white shadow-lg overflow-hidden max-h-64 overflow-y-auto">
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

export default function AdminCoursesPage() {
  const [structure, setStructure] = useState<Faculty[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  // form
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [unit, setUnit] = useState<string>("2");
  const [faculty, setFaculty] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("400");
  const [semester, setSemester] = useState("2nd Semester");

  const [query, setQuery] = useState("");

  const load = async () => {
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

    const s: Faculty[] = (facultyRows ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      departments: deptMap.get(f.id) ?? [],
    }));
    setStructure(s);
    if (!faculty) setFaculty(s[0]?.name ?? "");
    if (!department) setDepartment(s[0]?.departments?.[0]?.name ?? "");

    const { data: courseRows } = await supabase
      .from("courses")
      .select("id, code, title, unit, level, semester, faculties(name), departments(name)")
      .order("code", { ascending: true });

    const mapped: Course[] = (courseRows ?? []).map((c: any) => ({
      id: c.id,
      code: c.code,
      title: c.title,
      unit: c.unit,
      level: c.level,
      semester: c.semester,
      faculty: c.faculties?.name ?? "",
      department: c.departments?.name ?? "",
    }));
    setCourses(mapped);
  };

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const facultyOptions = useMemo(() => structure.map((f) => f.name), [structure]);

  const departmentOptions = useMemo(() => {
    const fac = structure.find((f) => f.name === faculty);
    return (fac?.departments ?? []).map((d) => d.name);
  }, [structure, faculty]);

  useEffect(() => {
    if (!departmentOptions.includes(department)) setDepartment(departmentOptions[0] ?? "");
  }, [departmentOptions, department]);

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((c) => {
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        c.faculty.toLowerCase().includes(q) ||
        c.level.toLowerCase().includes(q) ||
        c.semester.toLowerCase().includes(q)
      );
    });
  }, [courses, query]);

  const addCourse = async () => {
    const cCode = code.trim().toUpperCase();
    const cTitle = title.trim();
    const cFaculty = faculty.trim();
    const cDept = department.trim();
    const cLevel = level.trim();
    const cSem = semester.trim();
    const cUnitNum = Number(unit);

    if (!cCode) return alert("Please enter Course Code.");
    if (!cTitle) return alert("Please enter Course Title.");
    if (!cFaculty) return alert("Select Faculty.");
    if (!cDept) return alert("Select Department.");
    if (!cLevel) return alert("Select Level.");
    if (!cSem) return alert("Select Semester.");
    if (Number.isNaN(cUnitNum) || cUnitNum <= 0 || cUnitNum > 12) return alert("Unit must be 1–12.");

    const selectedFaculty = structure.find((f) => f.name === cFaculty);
    const selectedDepartment = selectedFaculty?.departments.find((d) => d.name === cDept);
    if (!selectedFaculty || !selectedDepartment) {
      return alert("Selected faculty/department is invalid.");
    }

    const { error: insertErr } = await supabase.from("courses").insert({
      code: cCode,
      title: cTitle,
      unit: cUnitNum,
      faculty_id: selectedFaculty.id,
      department_id: selectedDepartment.id,
      level: cLevel,
      semester: cSem,
    });
    if (insertErr) {
      return alert(`Unable to save course: ${insertErr.message}`);
    }

    setCode("");
    setTitle("");
    setUnit("2");
    await load();
  };

  const deleteCourse = async (id: string) => {
    const course = courses.find((c) => c.id === id);
    if (!course) return;

    const ok = confirm(`Delete course ${course.code}?`);
    if (!ok) return;
    const { error: delErr } = await supabase.from("courses").delete().eq("id", id);
    if (delErr) {
      alert(`Unable to delete course: ${delErr.message}`);
      return;
    }
    await load();
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Manage Courses</h1>
            </div>

            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Add course form */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Add Course</h2>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Course Code</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. SEN402"
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <div className="xl:col-span-2">
              <label className="block text-sm font-medium text-black mb-1.5">Course Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Software Engineering Economics"
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Unit</label>
              <input
                type="number"
                min={1}
                max={12}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <CustomDropdown label="Faculty" value={faculty} options={facultyOptions} onChange={setFaculty} />
            <CustomDropdown label="Department" value={department} options={departmentOptions} onChange={setDepartment} />
            <CustomDropdown label="Level" value={level} options={["100", "200", "300", "400"]} onChange={setLevel} />
            <CustomDropdown
              label="Semester"
              value={semester}
              options={["1st Semester", "2nd Semester", "Summer"]}
              onChange={setSemester}
            />

            <div className="md:col-span-2 xl:col-span-4">
              <button type="button" onClick={addCourse} className={buttonClass}>
                <span className="inline-flex items-center gap-2">
                  <FaPlus className="text-xs" />
                  Save Course
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="border border-gray-300 rounded-xl p-4">
          <div className="flex flex-col md:flex-row gap-3 items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses..."
              className="flex-1 w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
            />
            <div className="text-sm text-gray-700">
              Showing <span className="font-semibold text-black">{filteredCourses.length}</span> of{" "}
              <span className="font-semibold text-black">{courses.length}</span>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Courses</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold text-center">Unit</th>
                  <th className="px-4 py-3 font-semibold">Faculty</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold text-center">Level</th>
                  <th className="px-4 py-3 font-semibold">Semester</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map((c) => (
                  <tr key={c.id} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{c.code}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{c.title}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{c.unit}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{c.faculty}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{c.department}</td>
                    <td className="px-4 py-3 text-sm text-center text-gray-900">{c.level}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{c.semester}</td>
                    <td className="px-4 py-3 text-sm text-right">
                      <button
                        type="button"
                        onClick={() => deleteCourse(c.id)}
                        className="border border-black bg-black text-white px-3 py-2 rounded-lg text-xs hover:bg-gray-800 active:bg-white active:text-black transition"
                      >
                        <span className="inline-flex items-center gap-2">
                          <FaTrash className="text-[10px]" />
                          Delete
                        </span>
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredCourses.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-600">
                      No courses found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-gray-200 flex justify-end">
            <Link href="/admin/dashboard" className={buttonClass}>
              Done
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}