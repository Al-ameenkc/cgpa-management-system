"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaCheck, FaChevronDown, FaTrash } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type Faculty = { id: string; name: string; departments: { id: string; name: string }[] };
type Student = { id: string; faculty: string; department: string; level: string };
type AcademicSession = { id: string; name: string };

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
  faculty: string;
  department: string;
  facultyId: string;
  departmentId: string;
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
  lecturerFaculty: string;
  lecturerDepartment: string;
  courseIds: string[];
  session: string;
  semester: string;
  createdAt: string;
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

const dangerBtn =
  "px-3 py-2 rounded-lg bg-black text-white text-xs border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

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
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [loading, setLoading] = useState(true);

  const [groupAssignments, setGroupAssignments] = useState<GroupAssignment[]>([]);
  const [lecturerAssignments, setLecturerAssignments] = useState<LecturerAssignment[]>([]);

  const [session, setSession] = useState("");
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

  const load = async () => {
    setLoading(true);
    const [
      { data: facultyRows },
      { data: deptRows },
      { data: studentRows },
      { data: courseRows },
      { data: lecturerRows },
      { data: sessionRows },
      { data: groupRows },
      { data: lecturerAssignmentRows },
    ] = await Promise.all([
      supabase.from("faculties").select("id, name").order("name", { ascending: true }),
      supabase.from("departments").select("id, name, faculty_id").order("name", { ascending: true }),
      supabase.from("students").select("id, level, faculties(name), departments(name)"),
      supabase.from("courses").select("id, code, title, unit, level, semester, faculties(name), departments(name)"),
      supabase.from("lecturers").select("id, username, full_name, faculty_id, department_id, faculties(name), departments(name)"),
      supabase.from("academic_sessions").select("id, name").order("name", { ascending: false }),
      supabase
        .from("group_course_assignments")
        .select("id, level, semester, created_at, faculties(name), departments(name), academic_sessions(name), group_assignment_courses(course_id)")
        .order("created_at", { ascending: false }),
      supabase
        .from("lecturer_course_assignments")
        .select("id, semester, created_at, lecturers(username, full_name, faculties(name), departments(name)), academic_sessions(name), lecturer_assignment_courses(course_id)")
        .order("created_at", { ascending: false }),
    ]);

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

    const mappedStudents: Student[] = (studentRows ?? []).map((s: any) => ({
      id: s.id,
      level: s.level,
      faculty: s.faculties?.name ?? "",
      department: s.departments?.name ?? "",
    }));
    setStudents(mappedStudents);

    const mappedCourses: Course[] = (courseRows ?? []).map((c: any) => ({
      id: c.id,
      code: c.code,
      title: c.title,
      unit: c.unit,
      level: c.level,
      semester: c.semester,
      faculty: c.faculties?.name ?? "",
      department: c.departments?.name ?? "",
    }));
    setCourses(mappedCourses);

    const mappedLecturers: Lecturer[] = (lecturerRows ?? []).map((l: any) => ({
      id: l.id,
      name: l.full_name,
      username: l.username,
      faculty: l.faculties?.name ?? "",
      department: l.departments?.name ?? "",
      facultyId: l.faculty_id,
      departmentId: l.department_id,
    }));
    setLecturers(mappedLecturers);

    const mappedSessions: AcademicSession[] = (sessionRows ?? []).map((s) => ({ id: s.id, name: s.name }));
    setSessions(mappedSessions);
    if (!session && mappedSessions.length) setSession(mappedSessions[0].name);

    const mappedGroupAssignments: GroupAssignment[] = (groupRows ?? []).map((g: any) => ({
      id: g.id,
      faculty: g.faculties?.name ?? "",
      department: g.departments?.name ?? "",
      level: g.level,
      semester: g.semester,
      session: g.academic_sessions?.name ?? "",
      courseIds: (g.group_assignment_courses ?? []).map((x: any) => x.course_id),
      createdAt: g.created_at,
    }));
    setGroupAssignments(mappedGroupAssignments);

    const mappedLecturerAssignments: LecturerAssignment[] = (lecturerAssignmentRows ?? []).map((a: any) => ({
      id: a.id,
      lecturerUsername: a.lecturers?.username ?? "",
      lecturerName: a.lecturers?.full_name ?? "",
      lecturerFaculty: a.lecturers?.faculties?.name ?? "",
      lecturerDepartment: a.lecturers?.departments?.name ?? "",
      session: a.academic_sessions?.name ?? "",
      semester: a.semester,
      courseIds: (a.lecturer_assignment_courses ?? []).map((x: any) => x.course_id),
      createdAt: a.created_at,
    }));
    setLecturerAssignments(mappedLecturerAssignments);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // init faculty/department/lecturer defaults when data arrives
  useEffect(() => {
    if (!faculty && structure.length) setFaculty(structure[0]?.name ?? "");
    if (!department && structure.length) setDepartment(structure[0]?.departments?.[0]?.name ?? "");
    if (!selectedLecturer && lecturers.length) setSelectedLecturer(lecturers[0]?.username ?? "");
  }, [structure, lecturers, faculty, department, selectedLecturer]);

  const facultyOptions = useMemo(() => structure.map((f) => f.name), [structure]);

  const departmentOptions = useMemo(() => {
    const fac = structure.find((f) => f.name === faculty);
    return (fac?.departments ?? []).map((d) => d.name);
  }, [structure, faculty]);

  useEffect(() => {
    if (!departmentOptions.includes(department)) setDepartment(departmentOptions[0] ?? "");
  }, [departmentOptions, department]);

  const levelOptions = useMemo(() => {
    const scoped = students
      .filter((s) =>
        faculty && department
          ? s.faculty === faculty && s.department === department
          : true
      )
      .map((s) => s.level);
    return Array.from(new Set(scoped)).sort();
  }, [students, faculty, department]);
  const semesterOptions = useMemo(() => ["1st Semester", "2nd Semester", "Summer"], []);
  const sessionOptions = useMemo(() => sessions.map((s) => s.name), [sessions]);

  useEffect(() => {
    if (!session && sessionOptions.length) setSession(sessionOptions[0]);
  }, [session, sessionOptions]);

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

  const saveGroupAssignment = async () => {
    if (!faculty || !department || !level || !semester || !session) {
      alert("Please select faculty, department, level, semester and session.");
      return;
    }

    const selectedFaculty = structure.find((x) => x.name === faculty);
    const selectedDepartment = selectedFaculty?.departments.find((x) => x.name === department);
    const selectedSession = sessions.find((x) => x.name === session);
    if (!selectedFaculty || !selectedDepartment || !selectedSession) {
      alert("Invalid faculty, department, or session.");
      return;
    }

    const { data: assignmentRow, error: upsertErr } = await supabase
      .from("group_course_assignments")
      .upsert(
        {
          faculty_id: selectedFaculty.id,
          department_id: selectedDepartment.id,
          level,
          session_id: selectedSession.id,
          semester,
        },
        { onConflict: "faculty_id,department_id,level,session_id,semester" }
      )
      .select("id")
      .single();

    if (upsertErr || !assignmentRow) {
      alert(`Unable to save group assignment: ${upsertErr?.message ?? "Unknown error"}`);
      return;
    }

    const assignmentId = assignmentRow.id;
    const { error: clearErr } = await supabase
      .from("group_assignment_courses")
      .delete()
      .eq("assignment_id", assignmentId);
    if (clearErr) {
      alert(`Unable to update selected courses: ${clearErr.message}`);
      return;
    }

    if (selectedGroupCourseIds.length) {
      const { error: insertCoursesErr } = await supabase.from("group_assignment_courses").insert(
        selectedGroupCourseIds.map((courseId) => ({ assignment_id: assignmentId, course_id: courseId }))
      );
      if (insertCoursesErr) {
        alert(`Unable to save selected courses: ${insertCoursesErr.message}`);
        return;
      }
    }
    await load();
    alert("Group assignment saved.");
  };

  const deleteGroupAssignment = async (id: string) => {
    const ok = confirm("Delete this group assignment?");
    if (!ok) return;
    const { error: delErr } = await supabase.from("group_course_assignments").delete().eq("id", id);
    if (delErr) {
      alert(`Unable to delete assignment: ${delErr.message}`);
      return;
    }
    await load();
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
    const fac = selectedLecturerRecord?.faculty;
    const dep = selectedLecturerRecord?.department;
    return courses
      .filter((c) => c.semester === semester && (!fac || c.faculty === fac) && (!dep || c.department === dep))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [courses, semester, selectedLecturerRecord]);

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

  const saveLecturerAssignment = async () => {
    if (!selectedLecturerRecord) {
      alert("Please select a lecturer.");
      return;
    }

    const selectedSession = sessions.find((x) => x.name === session);
    if (!selectedSession) {
      alert("Please select a valid academic session.");
      return;
    }

    const { data: assignmentRow, error: upsertErr } = await supabase
      .from("lecturer_course_assignments")
      .upsert(
        {
          lecturer_id: selectedLecturerRecord.id,
          session_id: selectedSession.id,
          semester,
        },
        { onConflict: "lecturer_id,session_id,semester" }
      )
      .select("id")
      .single();

    if (upsertErr || !assignmentRow) {
      alert(`Unable to save lecturer assignment: ${upsertErr?.message ?? "Unknown error"}`);
      return;
    }

    const assignmentId = assignmentRow.id;
    const { error: clearErr } = await supabase
      .from("lecturer_assignment_courses")
      .delete()
      .eq("assignment_id", assignmentId);
    if (clearErr) {
      alert(`Unable to update selected courses: ${clearErr.message}`);
      return;
    }

    if (selectedLecturerCourseIds.length) {
      const { error: insertCoursesErr } = await supabase.from("lecturer_assignment_courses").insert(
        selectedLecturerCourseIds.map((courseId) => ({ assignment_id: assignmentId, course_id: courseId }))
      );
      if (insertCoursesErr) {
        alert(`Unable to save selected courses: ${insertCoursesErr.message}`);
        return;
      }
    }
    await load();
    alert("Lecturer assignment saved.");
  };

  const deleteLecturerAssignment = async (id: string) => {
    const ok = confirm("Delete this lecturer assignment?");
    if (!ok) return;
    const { error: delErr } = await supabase.from("lecturer_course_assignments").delete().eq("id", id);
    if (delErr) {
      alert(`Unable to delete lecturer assignment: ${delErr.message}`);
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

              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <CustomDropdown label="Faculty" value={faculty} options={facultyOptions} onChange={setFaculty} />
                <CustomDropdown label="Department" value={department} options={departmentOptions} onChange={setDepartment} />
                <CustomDropdown label="Level" value={level} options={levelOptions.length ? levelOptions : ["100", "200", "300", "400"]} onChange={setLevel} />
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

                <button
                  type="button"
                  onClick={saveGroupAssignment}
                  className={`${buttonClass} ${!session ? "opacity-60 cursor-not-allowed" : ""}`}
                  disabled={!session}
                  title={!session ? "Select session first" : "Save group assignment"}
                >
                  {session ? "Save Group Assignment" : "Select Session to Save"}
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
                      <th className="px-4 py-3 font-semibold">Faculty</th>
                      <th className="px-4 py-3 font-semibold">Department</th>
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
                        <td className="px-4 py-3 text-sm text-gray-900">{a.lecturerFaculty}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{a.lecturerDepartment}</td>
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
                        <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-600">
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