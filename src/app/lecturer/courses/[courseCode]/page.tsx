"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaCheck, FaChevronDown } from "react-icons/fa";

type LecturerProfile = {
  name: string;
  username: string;
  department: string;
  faculty: string;
};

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

type CourseRegistration = {
  id: string;
  matric: string;
  courseId: string;
  session: string;
  semester: string;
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

type ResultRowUI = {
  matric: string;
  name: string;
  department: string;
  ca: number | "";
  exam: number | "";
};

type CourseResultRecord = {
  id: string; // COURSEID__SESSION__SEM
  courseId: string;
  courseCode: string;
  session: string;
  semester: string;
  lecturerUsername: string;
  lecturerName: string;
  status: "draft" | "submitted";
  updatedAt: string;
  rows: Array<{
    matric: string;
    ca: number;
    exam: number;
  }>;
};

const COURSES_KEY = "miu_courses_v1";
const STUDENTS_KEY = "miu_students_v1";
const COURSE_REG_KEY = "miu_course_registrations_v1";
const LECTURER_ASSIGN_KEY = "miu_lecturer_assignments_v1";
const RESULTS_KEY = "miu_results_v1";

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

const lightBtn =
  "px-4 py-2 rounded-lg bg-white text-black text-sm border border-black hover:bg-gray-100 active:bg-black active:text-white transition";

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

function resultId(courseId: string, session: string, semester: string) {
  return `${courseId}__${session}__${semester}`.toUpperCase().replace(/\s+/g, "_");
}

function clampNumber(value: string, min: number, max: number): number | "" {
  const v = value.trim();
  if (v === "") return "";
  const n = Number(v);
  if (Number.isNaN(n)) return "";
  return Math.max(min, Math.min(max, n));
}

function stableRowsHash(rows: ResultRowUI[]) {
  // hash only marks (matric+ca+exam) to track unsaved changes
  return rows
    .map((r) => `${r.matric}:${typeof r.ca === "number" ? r.ca : ""}-${typeof r.exam === "number" ? r.exam : ""}`)
    .join("|");
}

function Dropdown({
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
        <div className="absolute z-30 mt-2 w-full rounded-xl border border-gray-300 bg-white shadow-lg overflow-hidden max-h-72 overflow-y-auto">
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

export default function LecturerCourseUploadPage() {
  const router = useRouter();
  const params = useParams();
  const courseCodeParam = String(params.courseCode ?? "").toUpperCase();

  const [profile, setProfile] = useState<LecturerProfile | null>(null);

  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);
  const [lecturerAssignments, setLecturerAssignments] = useState<LecturerAssignment[]>([]);
  const [resultsStore, setResultsStore] = useState<CourseResultRecord[]>([]);

  const [session, setSession] = useState<string>("");
  const [semester, setSemester] = useState<string>("");

  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<ResultRowUI[]>([]);
  const [pageError, setPageError] = useState("");

  // ✅ unsaved tracking
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const lastSavedHashRef = useRef<string>("");

  const load = () => {
    const p = localStorage.getItem("lecturerProfile");
    if (!p) {
      router.push("/lecturer-login");
      return;
    }
    try {
      setProfile(JSON.parse(p));
    } catch {
      router.push("/lecturer-login");
      return;
    }

    setCourses(Array.isArray(safeReadJSON<Course[]>(COURSES_KEY, [])) ? safeReadJSON<Course[]>(COURSES_KEY, []) : []);
    setStudents(Array.isArray(safeReadJSON<Student[]>(STUDENTS_KEY, [])) ? safeReadJSON<Student[]>(STUDENTS_KEY, []) : []);
    setRegistrations(
      Array.isArray(safeReadJSON<CourseRegistration[]>(COURSE_REG_KEY, []))
        ? safeReadJSON<CourseRegistration[]>(COURSE_REG_KEY, [])
        : []
    );
    setLecturerAssignments(
      Array.isArray(safeReadJSON<LecturerAssignment[]>(LECTURER_ASSIGN_KEY, []))
        ? safeReadJSON<LecturerAssignment[]>(LECTURER_ASSIGN_KEY, [])
        : []
    );
    setResultsStore(
      Array.isArray(safeReadJSON<CourseResultRecord[]>(RESULTS_KEY, []))
        ? safeReadJSON<CourseResultRecord[]>(RESULTS_KEY, [])
        : []
    );
  };

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem(RESULTS_KEY, JSON.stringify(resultsStore));
  }, [resultsStore]);

  // warn on refresh/close if unsaved
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!unsavedChanges) return;
      e.preventDefault();
      e.returnValue = ""; // required for browser prompt
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [unsavedChanges]);

  const course = useMemo(() => {
    return courses.find((c) => c.code.toUpperCase() === courseCodeParam) ?? null;
  }, [courses, courseCodeParam]);

  // session/semester options (from admin assignments)
  const assignmentOptions = useMemo(() => {
    if (!profile || !course) return [];

    const list = lecturerAssignments
      .filter(
        (a) =>
          a.lecturerUsername.toUpperCase() === profile.username.toUpperCase() &&
          a.courseIds.includes(course.id)
      )
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

    const seen = new Set<string>();
    const opts: { session: string; semester: string }[] = [];
    for (const a of list) {
      const key = `${a.session}__${a.semester}`.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      opts.push({ session: a.session, semester: a.semester });
    }
    return opts;
  }, [lecturerAssignments, profile, course]);

  const sessionOptions = useMemo(() => Array.from(new Set(assignmentOptions.map((x) => x.session))), [assignmentOptions]);

  const semesterOptions = useMemo(() => {
    const filtered = assignmentOptions.filter((x) => x.session === session);
    return Array.from(new Set(filtered.map((x) => x.semester)));
  }, [assignmentOptions, session]);

  useEffect(() => {
    if (!assignmentOptions.length) return;
    if (!session) setSession(assignmentOptions[0].session);

    const firstForSession = assignmentOptions.find((x) => x.session === (session || assignmentOptions[0].session));
    if (!semester && firstForSession) setSemester(firstForSession.semester);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignmentOptions]);

  useEffect(() => {
    if (semesterOptions.length && !semesterOptions.includes(semester)) {
      setSemester(semesterOptions[0]);
    }
  }, [semesterOptions, semester]);

  const assignedToLecturer = useMemo(() => {
    if (!profile || !course || !session || !semester) return false;
    return lecturerAssignments.some(
      (a) =>
        a.lecturerUsername.toUpperCase() === profile.username.toUpperCase() &&
        a.session === session &&
        a.semester === semester &&
        a.courseIds.includes(course.id)
    );
  }, [lecturerAssignments, profile, course, session, semester]);

  const currentResultRecord = useMemo(() => {
    if (!course || !session || !semester) return null;
    const id = resultId(course.id, session, semester);
    return resultsStore.find((x) => x.id === id) ?? null;
  }, [resultsStore, course, session, semester]);

  const statusBadge = useMemo(() => {
    const st = currentResultRecord?.status ?? "draft";
    return st === "submitted"
      ? { text: "Submitted", cls: "border-gray-300 bg-gray-50 text-black" }
      : { text: "Draft", cls: "border-black bg-white text-black" };
  }, [currentResultRecord]);

  // Build roster from real registrations + existing saved results
  useEffect(() => {
    if (!course) {
      setPageError("Course not found. Admin must create the course in Admin → Courses.");
      setRows([]);
      return;
    }

    if (!profile) {
      setPageError("Lecturer session not found. Please login again.");
      setRows([]);
      return;
    }

    if (!session || !semester) {
      setPageError("No session/semester available. Admin must assign this course to you in Admin → Assignments.");
      setRows([]);
      return;
    }

    if (!assignedToLecturer) {
      setPageError("You are not assigned to this course for the selected session/semester.");
    } else {
      setPageError("");
    }

    const regs = registrations.filter(
      (r) => r.courseId === course.id && r.session === session && r.semester === semester
    );

    const studentMap = new Map(students.map((s) => [s.matric.toUpperCase(), s]));
    const roster = regs
      .map((r) => studentMap.get(r.matric.toUpperCase()))
      .filter(Boolean) as Student[];

    const existing = currentResultRecord;
    const existingMap = new Map<string, { ca: number; exam: number }>();
    existing?.rows?.forEach((x) => existingMap.set(x.matric.toUpperCase(), { ca: x.ca, exam: x.exam }));

    const newRows: ResultRowUI[] = roster
      .sort((a, b) => a.matric.localeCompare(b.matric))
      .map((s) => {
        const prev = existingMap.get(s.matric.toUpperCase());
        return {
          matric: s.matric.toUpperCase(),
          name: s.fullName,
          department: s.department,
          ca: prev ? prev.ca : "",
          exam: prev ? prev.exam : "",
        };
      });

    setRows(newRows);
    setDepartmentFilter("All Departments");
    setSearch("");

    // ✅ reset "last saved" hash to what is currently loaded from storage
    const h = stableRowsHash(newRows);
    lastSavedHashRef.current = h;
    setUnsavedChanges(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, profile, session, semester, assignedToLecturer, registrations, students, currentResultRecord]);

  // detect unsaved changes
  useEffect(() => {
    const now = stableRowsHash(rows);
    setUnsavedChanges(now !== lastSavedHashRef.current);
  }, [rows]);

  const departmentOptions = useMemo(() => {
    const uniq = Array.from(new Set(rows.map((r) => r.department))).sort();
    return ["All Departments", ...uniq];
  }, [rows]);

  const filteredRows = useMemo(() => {
    let list = rows;

    if (departmentFilter !== "All Departments") list = list.filter((r) => r.department === departmentFilter);

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((r) => r.matric.toLowerCase().includes(q) || r.name.toLowerCase().includes(q));
    }

    return list;
  }, [rows, departmentFilter, search]);

  const computedRows = useMemo(() => {
    return filteredRows.map((r) => {
      const ca = typeof r.ca === "number" ? r.ca : 0;
      const exam = typeof r.exam === "number" ? r.exam : 0;
      return { ...r, total: ca + exam };
    });
  }, [filteredRows]);

  const canEdit = assignedToLecturer;

  const handleChange = (matric: string, field: "ca" | "exam", value: string) => {
    if (!canEdit) return;
    setRows((prev) =>
      prev.map((r) => {
        if (r.matric !== matric) return r;
        if (field === "ca") return { ...r, ca: clampNumber(value, 0, 30) };
        return { ...r, exam: clampNumber(value, 0, 70) };
      })
    );
  };

  const save = (status: "draft" | "submitted") => {
    if (!profile || !course) return;
    if (!canEdit) return alert("You are not assigned to this course.");

    const id = resultId(course.id, session, semester);

    const payloadRows = rows.map((r) => ({
      matric: r.matric.toUpperCase(),
      ca: typeof r.ca === "number" ? r.ca : 0,
      exam: typeof r.exam === "number" ? r.exam : 0,
    }));

    const record: CourseResultRecord = {
      id,
      courseId: course.id,
      courseCode: course.code,
      session,
      semester,
      lecturerUsername: profile.username.toUpperCase(),
      lecturerName: profile.name,
      status,
      updatedAt: new Date().toISOString(),
      rows: payloadRows,
    };

    const next = (() => {
      const exists = resultsStore.some((x) => x.id === id);
      if (exists) return resultsStore.map((x) => (x.id === id ? record : x));
      return [record, ...resultsStore];
    })();

    setResultsStore(next);
    localStorage.setItem(RESULTS_KEY, JSON.stringify(next));

    // ✅ mark as saved
    lastSavedHashRef.current = stableRowsHash(rows);
    setUnsavedChanges(false);

    alert(status === "draft" ? "Draft saved." : "Results submitted.");
    if (status === "submitted") router.push("/lecturer/dashboard");
  };

  const safeBack = () => {
    if (unsavedChanges) {
      const ok = confirm("You have unsaved work. Do you want to go back? Unsaved changes will be lost.");
      if (!ok) return;
      // ✅ cancel/discard unsaved edits by navigating away (we do not auto-save)
    }
    router.push("/lecturer/dashboard");
  };

  if (!profile) return null;

  return (
    <main className="min-h-screen bg-white p-4 md:p-8 pb-24">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Lecturer Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Upload Results: {courseCodeParam}
              </h1>

              <div className="mt-2 flex flex-wrap gap-2 items-center">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs border ${statusBadge.cls}`}>
                  Status: {statusBadge.text}
                </span>

                {unsavedChanges && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs border border-black bg-white text-black">
                    Unsaved changes
                  </span>
                )}

                {course && (
                  <span className="text-xs text-gray-300">
                    {course.title} • {course.unit} unit(s)
                  </span>
                )}
              </div>

              {pageError && (
                <div className="mt-4 border border-red-200 bg-red-50 rounded-xl p-3 text-sm text-red-700">
                  {pageError}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={safeBack}
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Controls</h2>
          <p className="text-xs text-gray-600 mt-1">
            Session/Semester options are controlled by Admin Assignments.
          </p>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <Dropdown
              label="Session"
              value={session || "Select"}
              options={sessionOptions.length ? sessionOptions : ["No session found"]}
              onChange={(v) => setSession(v)}
            />
            <Dropdown
              label="Semester"
              value={semester || "Select"}
              options={semesterOptions.length ? semesterOptions : ["No semester found"]}
              onChange={(v) => setSemester(v)}
            />
            <Dropdown
              label="Department Filter"
              value={departmentFilter}
              options={departmentOptions}
              onChange={setDepartmentFilter}
            />
            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Search</label>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by matric or name..."
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>
          </div>

          {!canEdit && (
            <div className="mt-4 border border-gray-300 rounded-xl p-4 text-sm text-gray-700">
              Editing is disabled because you are not assigned to this course for the selected session/semester.
            </div>
          )}
        </div>

        {/* Table */}
        <div className="border border-gray-300 rounded-2xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Registered Students</h2>
            <p className="text-xs text-gray-300 mt-1">CA ≤ 30 • Exam ≤ 70</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">S/N</th>
                  <th className="px-4 py-3 font-semibold">Matric</th>
                  <th className="px-4 py-3 font-semibold">Student Name</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold text-center">CA (≤30)</th>
                  <th className="px-4 py-3 font-semibold text-center">Exam (≤70)</th>
                  <th className="px-4 py-3 font-semibold text-center">Total</th>
                </tr>
              </thead>

              <tbody>
                {computedRows.map((r, idx) => (
                  <tr key={r.matric} className="border-t border-gray-200">
                    <td className="px-4 py-3 text-sm text-gray-900">{idx + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{r.matric}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{r.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{r.department}</td>

                    <td className="px-4 py-3 text-sm text-center">
                      <input
                        type="number"
                        min={0}
                        max={30}
                        value={r.ca}
                        disabled={!canEdit}
                        onChange={(e) => handleChange(r.matric, "ca", e.target.value)}
                        className={`w-24 text-center rounded-lg border px-2 py-2 outline-none ${
                          canEdit
                            ? "border-gray-300 text-black focus:border-black"
                            : "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                        }`}
                        placeholder="0"
                      />
                    </td>

                    <td className="px-4 py-3 text-sm text-center">
                      <input
                        type="number"
                        min={0}
                        max={70}
                        value={r.exam}
                        disabled={!canEdit}
                        onChange={(e) => handleChange(r.matric, "exam", e.target.value)}
                        className={`w-24 text-center rounded-lg border px-2 py-2 outline-none ${
                          canEdit
                            ? "border-gray-300 text-black focus:border-black"
                            : "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                        }`}
                        placeholder="0"
                      />
                    </td>

                    <td className="px-4 py-3 text-sm text-center font-semibold text-black">
                      {r.total}
                    </td>
                  </tr>
                ))}

                {computedRows.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-600">
                      No registered students found for {session || "—"} • {semester || "—"}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sticky footer actions */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-300">
          <div className="max-w-7xl mx-auto p-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="text-sm text-gray-700">
              Course: <span className="font-semibold text-black">{courseCodeParam}</span>
              {" "}• {session || "—"} • {semester || "—"}
              {" "}• Students: <span className="font-semibold text-black">{rows.length}</span>
            </div>

            <div className="flex gap-2">
              <button type="button" className={lightBtn} onClick={() => save("draft")} disabled={!canEdit}>
                Save Draft
              </button>
              <button type="button" className={buttonClass} onClick={() => save("submitted")} disabled={!canEdit}>
                Submit Results
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}