"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaCheck, FaChevronDown, FaTrash } from "react-icons/fa";

type Faculty = { id: string; name: string; departments: string[] };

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

type Lecturer = {
  id: string;
  name: string;
  username: string;
  password: string;
  faculty: string;
  department: string;
  createdAt: string;
};

type GroupAssignment = {
  id: string;
  faculty: string;
  department: string;
  level: string;
  semester: string;
  session: string;
  courseIds: string[];
  createdAt: string;
};

type LecturerAssignment = {
  id: string;
  lecturerUsername: string;
  lecturerName: string;
  courseIds: string[];
  session: string;
  semester: string;
  createdAt: string;
};

const STRUCTURE_KEY = "miu_structure_faculties_v1";
const COURSES_KEY = "miu_courses_v1";
const LECTURERS_KEY = "miu_lecturers_v1";

const GROUP_ASSIGN_KEY = "miu_group_assignments_v1";
const LECTURER_ASSIGN_KEY = "miu_lecturer_assignments_v1";

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

const dangerBtn =
  "px-3 py-2 rounded-lg bg-black text-white text-xs border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

function safeReadJSON<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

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

function buildGroupAssignmentId(
  faculty: string,
  department: string,
  level: string,
  semester: string,
  session: string
) {
  return `GRP__${faculty}__${department}__${level}__${semester}__${session}`
    .toUpperCase()
    .replace(/\s+/g, "_");
}

function buildLecturerAssignmentId(username: string, semester: string, session: string) {
  return `LEC__${username}__${semester}__${session}`.toUpperCase().replace(/\s+/g, "_");
}

export default function AdminAssignmentsPage() {
  const [structure, setStructure] = useState<Faculty[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);

  const [groupAssignments, setGroupAssignments] = useState<GroupAssignment[]>([]);
  const [lecturerAssignments, setLecturerAssignments] = useState<LecturerAssignment[]>([]);

  const [session, setSession] = useState("2025/2026");
  const [semester, setSemester] = useState("2nd Semester");

  // group selection
  const [faculty, setFaculty] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("400");
  const [selectedGroupCourseIds, setSelectedGroupCourseIds] = useState<string[]>([]);

  // lecturer selection
  const [selectedLecturer, setSelectedLecturer] = useState<string>("");
  const [selectedLecturerCourseIds, setSelectedLecturerCourseIds] = useState<string[]>([]);

  const [tab, setTab] = useState<"group" | "lecturer">("group");

  const load = () => {
    const s = safeReadJSON<Faculty[]>(STRUCTURE_KEY, []);
    setStructure(Array.isArray(s) ? s : []);

    const c = safeReadJSON<Course[]>(COURSES_KEY, []);
    setCourses(Array.isArray(c) ? c : []);

    const l = safeReadJSON<Lecturer[]>(LECTURERS_KEY, []);
    setLecturers(Array.isArray(l) ? l : []);

    const ga = safeReadJSON<GroupAssignment[]>(GROUP_ASSIGN_KEY, []);
    setGroupAssignments(Array.isArray(ga) ? ga : []);

    const la = safeReadJSON<LecturerAssignment[]>(LECTURER_ASSIGN_KEY, []);
    setLecturerAssignments(Array.isArray(la) ? la : []);
  };

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // init faculty/department/lecturer defaults when data arrives
  useEffect(() => {
    if (!faculty && structure.length) setFaculty(structure[0]?.name ?? "");
    if (!department && structure.length) setDepartment(structure[0]?.departments?.[0] ?? "");
    if (!selectedLecturer && lecturers.length) setSelectedLecturer(lecturers[0]?.username ?? "");
  }, [structure, lecturers, faculty, department, selectedLecturer]);

  const facultyOptions = useMemo(() => structure.map((f) => f.name), [structure]);

  const departmentOptions = useMemo(() => {
    const fac = structure.find((f) => f.name === faculty);
    return fac?.departments ?? [];
  }, [structure, faculty]);

  useEffect(() => {
    if (!departmentOptions.includes(department)) setDepartment(departmentOptions[0] ?? "");
  }, [departmentOptions, department]);

  const levelOptions = useMemo(() => ["100", "200", "300", "400"], []);
  const semesterOptions = useMemo(() => ["1st Semester", "2nd Semester"], []);
  const sessionOptions = useMemo(() => ["2025/2026", "2024/2025", "2023/2024"], []);

  // GROUP: courses for selected group
  const groupCourses = useMemo(() => {
    if (!faculty || !department || !level || !semester) return [];
    return courses
      .filter(
        (c) =>
          c.faculty === faculty &&
          c.department === department &&
          c.level === level &&
          c.semester === semester
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [courses, faculty, department, level, semester]);

  useEffect(() => {
    if (!faculty || !department || !level || !semester || !session) return;
    const id = buildGroupAssignmentId(faculty, department, level, semester, session);
    const existing = groupAssignments.find((g) => g.id === id);
    setSelectedGroupCourseIds(existing?.courseIds ?? []);
  }, [faculty, department, level, semester, session, groupAssignments]);

  const toggleGroupCourse = (id: string) => {
    setSelectedGroupCourseIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const saveGroupAssignment = () => {
    if (!faculty || !department || !level || !semester || !session) {
      alert("Please select faculty, department, level, semester and session.");
      return;
    }

    const id = buildGroupAssignmentId(faculty, department, level, semester, session);
    const record: GroupAssignment = {
      id,
      faculty,
      department,
      level,
      semester,
      session,
      courseIds: selectedGroupCourseIds,
      createdAt: new Date().toISOString(),
    };

    const next = (() => {
      const exists = groupAssignments.some((x) => x.id === id);
      if (exists) return groupAssignments.map((x) => (x.id === id ? record : x));
      return [record, ...groupAssignments];
    })();

    setGroupAssignments(next);
    localStorage.setItem(GROUP_ASSIGN_KEY, JSON.stringify(next));
    alert("Group assignment saved.");
  };

  const deleteGroupAssignment = (id: string) => {
    const ok = confirm("Delete this group assignment?");
    if (!ok) return;
    const next = groupAssignments.filter((x) => x.id !== id);
    setGroupAssignments(next);
    localStorage.setItem(GROUP_ASSIGN_KEY, JSON.stringify(next));
  };

  // LECTURER
  const lecturerOptions = useMemo(
    () => lecturers.map((l) => `${l.username} — ${l.name}`),
    [lecturers]
  );

  const selectedLecturerRecord = useMemo(() => {
    return lecturers.find((l) => l.username === selectedLecturer) ?? null;
  }, [lecturers, selectedLecturer]);

  const lecturerCoursePool = useMemo(() => {
    return courses
      .filter((c) => c.semester === semester)
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [courses, semester]);

  useEffect(() => {
    if (!selectedLecturer || !semester || !session) return;
    const id = buildLecturerAssignmentId(selectedLecturer, semester, session);
    const existing = lecturerAssignments.find((a) => a.id === id);
    setSelectedLecturerCourseIds(existing?.courseIds ?? []);
  }, [selectedLecturer, semester, session, lecturerAssignments]);

  const toggleLecturerCourse = (courseId: string) => {
    setSelectedLecturerCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((x) => x !== courseId) : [...prev, courseId]
    );
  };

  const saveLecturerAssignment = () => {
    if (!selectedLecturerRecord) {
      alert("Please select a lecturer.");
      return;
    }

    const id = buildLecturerAssignmentId(selectedLecturerRecord.username, semester, session);
    const record: LecturerAssignment = {
      id,
      lecturerUsername: selectedLecturerRecord.username,
      lecturerName: selectedLecturerRecord.name,
      courseIds: selectedLecturerCourseIds,
      semester,
      session,
      createdAt: new Date().toISOString(),
    };

    const next = (() => {
      const exists = lecturerAssignments.some((x) => x.id === id);
      if (exists) return lecturerAssignments.map((x) => (x.id === id ? record : x));
      return [record, ...lecturerAssignments];
    })();

    setLecturerAssignments(next);
    localStorage.setItem(LECTURER_ASSIGN_KEY, JSON.stringify(next));
    alert("Lecturer assignment saved.");
  };

  const deleteLecturerAssignment = (id: string) => {
    const ok = confirm("Delete this lecturer assignment?");
    if (!ok) return;
    const next = lecturerAssignments.filter((x) => x.id !== id);
    setLecturerAssignments(next);
    localStorage.setItem(LECTURER_ASSIGN_KEY, JSON.stringify(next));
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Assignments</h1>
              <p className="text-sm text-gray-200 mt-2">Assign courses to groups and lecturers.</p>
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

        {/* Tabs */}
        <div className="border border-gray-300 rounded-2xl p-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("group")}
              className={`px-3 py-2 rounded-lg text-sm border transition ${
                tab === "group"
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-gray-300 hover:border-black"
              }`}
            >
              Student Group
            </button>

            <button
              type="button"
              onClick={() => setTab("lecturer")}
              className={`px-3 py-2 rounded-lg text-sm border transition ${
                tab === "lecturer"
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-gray-300 hover:border-black"
              }`}
            >
              Lecturer
            </button>
          </div>
        </div>

        {/* Shared meta */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Session & Semester</h2>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <CustomDropdown label="Session" value={session} options={sessionOptions} onChange={setSession} />
            <CustomDropdown label="Semester" value={semester} options={semesterOptions} onChange={setSemester} />
          </div>
        </div>

        {/* GROUP TAB */}
        {tab === "group" && (
          <>
            <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
              <h2 className="text-lg font-semibold text-black">Select Student Group</h2>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                <CustomDropdown label="Faculty" value={faculty} options={facultyOptions} onChange={setFaculty} />
                <CustomDropdown label="Department" value={department} options={departmentOptions} onChange={setDepartment} />
                <CustomDropdown label="Level" value={level} options={levelOptions} onChange={setLevel} />
                <CustomDropdown label="Semester" value={semester} options={semesterOptions} onChange={setSemester} />
              </div>
            </div>

            <div className="border border-gray-300 rounded-2xl overflow-hidden">
              <div className="bg-black text-white px-4 py-3">
                <h2 className="font-semibold">Select Courses for Group</h2>
                <p className="text-xs text-gray-300 mt-1">
                  {faculty} • {department} • {level} • {semester} • {session}
                </p>
              </div>

              <div className="p-4 md:p-6 space-y-3">
                {groupCourses.length === 0 ? (
                  <div className="border border-gray-300 rounded-xl p-4 text-sm text-gray-700">
                    No courses found for this group. Add courses first in Admin → Courses.
                  </div>
                ) : (
                  groupCourses.map((c) => {
                    const checked = selectedGroupCourseIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleGroupCourse(c.id)}
                        className={`w-full text-left border rounded-xl p-4 transition ${
                          checked ? "border-black bg-gray-50" : "border-gray-300 bg-white hover:border-black"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-black">
                              {c.code} • {c.unit} Unit(s)
                            </p>
                            <p className="text-sm text-gray-800 mt-1">{c.title}</p>
                          </div>

                          <div
                            className={`h-6 w-6 rounded-md border flex items-center justify-center ${
                              checked ? "border-black bg-black text-white" : "border-gray-300 text-transparent"
                            }`}
                          >
                            <FaCheck className="text-xs" />
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* saved group assignments */}
            <div className="border border-gray-300 rounded-2xl overflow-hidden">
              <div className="bg-black text-white px-4 py-3">
                <h2 className="font-semibold">Saved Group Assignments</h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px]">
                  <thead className="bg-gray-100">
                    <tr className="text-left text-sm text-black">
                      <th className="px-4 py-3 font-semibold">Faculty</th>
                      <th className="px-4 py-3 font-semibold">Department</th>
                      <th className="px-4 py-3 font-semibold text-center">Level</th>
                      <th className="px-4 py-3 font-semibold">Semester</th>
                      <th className="px-4 py-3 font-semibold">Session</th>
                      <th className="px-4 py-3 font-semibold text-center">Courses</th>
                      <th className="px-4 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupAssignments.map((g) => (
                      <tr key={g.id} className="border-t border-gray-200">
                        <td className="px-4 py-3 text-sm text-gray-900">{g.faculty}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{g.department}</td>
                        <td className="px-4 py-3 text-sm text-center text-gray-900">{g.level}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{g.semester}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{g.session}</td>
                        <td className="px-4 py-3 text-sm text-center text-gray-900">{g.courseIds.length}</td>
                        <td className="px-4 py-3 text-sm text-right">
                          <button type="button" onClick={() => deleteGroupAssignment(g.id)} className={dangerBtn}>
                            <span className="inline-flex items-center gap-2">
                              <FaTrash className="text-[10px]" />
                              Delete
                            </span>
                          </button>
                        </td>
                      </tr>
                    ))}

                    {groupAssignments.length === 0 && (
                      <tr className="border-t border-gray-200">
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-600">
                          No group assignments yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ✅ ONLY ONE SAVE BUTTON (sticky) */}
            <div className="sticky bottom-0 z-20 bg-white border border-gray-300 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="text-sm text-gray-700">
                  Selected courses:{" "}
                  <span className="font-semibold text-black">{selectedGroupCourseIds.length}</span>
                  {" "}• {faculty} • {department} • {level} • {semester} • {session}
                </div>

                <button type="button" onClick={saveGroupAssignment} className={buttonClass}>
                  Save Group Assignment
                </button>
              </div>
            </div>
          </>
        )}

        {/* LECTURER TAB */}
        {tab === "lecturer" && (
          <>
            <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
              <h2 className="text-lg font-semibold text-black">Assign Courses to Lecturer</h2>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <CustomDropdown
                  label="Lecturer"
                  value={
                    selectedLecturerRecord
                      ? `${selectedLecturerRecord.username} — ${selectedLecturerRecord.name}`
                      : "Select Lecturer"
                  }
                  options={lecturerOptions}
                  onChange={(val) => {
                    const username = val.split("—")[0].trim();
                    setSelectedLecturer(username);
                  }}
                  placeholder="Select lecturer"
                />

                <div className="border border-gray-300 rounded-xl p-4">
                  <p className="text-sm font-semibold text-black">Details</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {selectedLecturerRecord
                      ? `${selectedLecturerRecord.faculty} • ${selectedLecturerRecord.department}`
                      : "No lecturer selected"}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {session} • {semester}
                  </p>
                  <p className="text-xs text-gray-600 mt-2">
                    Selected courses:{" "}
                    <span className="font-semibold text-black">{selectedLecturerCourseIds.length}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="border border-gray-300 rounded-2xl overflow-hidden">
              <div className="bg-black text-white px-4 py-3">
                <h2 className="font-semibold">Select Courses</h2>
                <p className="text-xs text-gray-300 mt-1">Semester filter applied: {semester}</p>
              </div>

              <div className="p-4 md:p-6 space-y-3">
                {lecturerCoursePool.length === 0 ? (
                  <div className="border border-gray-300 rounded-xl p-4 text-sm text-gray-700">
                    No courses found. Add courses first.
                  </div>
                ) : (
                  lecturerCoursePool.map((c) => {
                    const checked = selectedLecturerCourseIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleLecturerCourse(c.id)}
                        className={`w-full text-left border rounded-xl p-4 transition ${
                          checked ? "border-black bg-gray-50" : "border-gray-300 bg-white hover:border-black"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-black">
                              {c.code} • {c.unit} Unit(s)
                            </p>
                            <p className="text-sm text-gray-800 mt-1">{c.title}</p>
                            <p className="text-xs text-gray-600 mt-1">
                              {c.faculty} • {c.department} • {c.level} Level • {c.semester}
                            </p>
                          </div>

                          <div
                            className={`h-6 w-6 rounded-md border flex items-center justify-center ${
                              checked ? "border-black bg-black text-white" : "border-gray-300 text-transparent"
                            }`}
                          >
                            <FaCheck className="text-xs" />
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* saved lecturer assignments */}
            <div className="border border-gray-300 rounded-2xl overflow-hidden">
              <div className="bg-black text-white px-4 py-3">
                <h2 className="font-semibold">Saved Lecturer Assignments</h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px]">
                  <thead className="bg-gray-100">
                    <tr className="text-left text-sm text-black">
                      <th className="px-4 py-3 font-semibold">Lecturer</th>
                      <th className="px-4 py-3 font-semibold">Username</th>
                      <th className="px-4 py-3 font-semibold">Session</th>
                      <th className="px-4 py-3 font-semibold">Semester</th>
                      <th className="px-4 py-3 font-semibold text-center">Courses</th>
                      <th className="px-4 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lecturerAssignments.map((a) => (
                      <tr key={a.id} className="border-t border-gray-200">
                        <td className="px-4 py-3 text-sm text-gray-900">{a.lecturerName}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{a.lecturerUsername}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{a.session}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{a.semester}</td>
                        <td className="px-4 py-3 text-sm text-center text-gray-900">{a.courseIds.length}</td>
                        <td className="px-4 py-3 text-sm text-right">
                          <button type="button" onClick={() => deleteLecturerAssignment(a.id)} className={dangerBtn}>
                            <span className="inline-flex items-center gap-2">
                              <FaTrash className="text-[10px]" />
                              Delete
                            </span>
                          </button>
                        </td>
                      </tr>
                    ))}

                    {lecturerAssignments.length === 0 && (
                      <tr className="border-t border-gray-200">
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-600">
                          No lecturer assignments yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ✅ ONLY ONE SAVE BUTTON (sticky) */}
            <div className="sticky bottom-0 z-20 bg-white border border-gray-300 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="text-sm text-gray-700">
                  Selected courses:{" "}
                  <span className="font-semibold text-black">{selectedLecturerCourseIds.length}</span>
                  {selectedLecturerRecord ? (
                    <>
                      {" "}• Lecturer:{" "}
                      <span className="font-semibold text-black">{selectedLecturerRecord.username}</span>
                      {" "}• {session} • {semester}
                    </>
                  ) : (
                    <> • Select a lecturer to save</>
                  )}
                </div>

                <button type="button" onClick={saveLecturerAssignment} className={buttonClass}>
                  Save Assignment
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}