"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaCheck, FaChevronDown, FaPrint, FaSave, FaTrash } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type Faculty = { id: string; name: string; departments: { id: string; name: string }[] };

type StudentProfile = {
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

type ResultItem = {
  id: string;
  session: string;
  semester: string;
  courseCode: string;
  courseTitle: string;
  unit: number;
  lecturerName: string;
  ca: number;
  exam: number;
  total: number;
};

type RegistrationItem = {
  id: string;
  session: string;
  semester: string;
  courseCode: string;
  courseTitle: string;
  unit: number;
  createdAt: string;
};

type SemesterGroup = {
  key: string;
  session: string;
  semester: string;
  registrations: RegistrationItem[];
  results: ResultItem[];
};

type ResultRow = {
  id: string;
  ca: number;
  exam: number;
  total: number;
  created_at: string;
  course_results:
    | {
        semester: string;
        academic_sessions: { name: string }[] | { name: string } | null;
        courses: { code: string; title: string; unit: number }[] | { code: string; title: string; unit: number } | null;
        lecturers: { full_name: string }[] | { full_name: string } | null;
      }[]
    | {
        semester: string;
        academic_sessions: { name: string }[] | { name: string } | null;
        courses: { code: string; title: string; unit: number }[] | { code: string; title: string; unit: number } | null;
        lecturers: { full_name: string }[] | { full_name: string } | null;
      }
    | null;
};

type RegistrationRow = {
  id: string;
  semester: string;
  created_at: string;
  academic_sessions: { name: string }[] | { name: string } | null;
  courses: { code: string; title: string; unit: number }[] | { code: string; title: string; unit: number } | null;
};

type StudentRow = {
  id: string;
  full_name: string;
  matric: string;
  dob: string;
  level: string;
  passport_url: string | null;
  is_login_enabled: boolean;
  is_course_reg_enabled: boolean;
  created_at: string;
  faculties: { name: string }[] | { name: string } | null;
  departments: { name: string }[] | { name: string } | null;
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

function normalizeMatric(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

function firstRelation<T>(value: T[] | T | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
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

export default function AdminStudentProfilePage() {
  const params = useParams();
  const router = useRouter();
  const matricParam = decodeURIComponent(String(params.matric ?? ""));

  const [structure, setStructure] = useState<Faculty[]>([]);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);

  const [fullName, setFullName] = useState("");
  const [matric, setMatric] = useState("");
  const [dob, setDob] = useState("");
  const [faculty, setFaculty] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("400");
  const [passportDataUrl, setPassportDataUrl] = useState<string | undefined>(undefined);
  const [isLoginEnabled, setIsLoginEnabled] = useState(true);
  const [isCourseRegEnabled, setIsCourseRegEnabled] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");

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

      const { data: studentRow, error: studentErr } = await supabase
        .from("students")
        .select(
          "id, full_name, matric, dob, level, passport_url, is_login_enabled, is_course_reg_enabled, created_at, faculties(name), departments(name)"
        )
        .eq("matric", matricParam)
        .maybeSingle();

      if (studentErr) {
        setError(studentErr.message);
        setLoading(false);
        return;
      }

      if (!studentRow) {
        setStudent(null);
        setResults([]);
        setRegistrations([]);
        setLoading(false);
        return;
      }

      const typedStudentRow = studentRow as StudentRow;
      const facultyRow = firstRelation(typedStudentRow.faculties);
      const departmentRow = firstRelation(typedStudentRow.departments);

      const mappedStudent: StudentProfile = {
        id: studentRow.id,
        fullName: studentRow.full_name,
        matric: studentRow.matric,
        dob: studentRow.dob,
        faculty: facultyRow?.name ?? "",
        department: departmentRow?.name ?? "",
        level: studentRow.level,
        passportDataUrl: studentRow.passport_url ?? undefined,
        isLoginEnabled: Boolean(studentRow.is_login_enabled),
        isCourseRegEnabled: Boolean(studentRow.is_course_reg_enabled),
        createdAt: studentRow.created_at,
      };
      setStudent(mappedStudent);

      const { data: resultRows, error: resultsErr } = await supabase
        .from("course_result_rows")
        .select(
          "id, ca, exam, total, created_at, course_results!inner(semester, academic_sessions(name), courses(code, title, unit), lecturers(full_name))"
        )
        .eq("student_id", mappedStudent.id)
        .eq("course_results.status", "submitted")
        .order("created_at", { ascending: false });

      if (resultsErr) {
        setError(resultsErr.message);
        setResults([]);
      } else {
        const mappedResults: ResultItem[] = ((resultRows ?? []) as ResultRow[]).map((row) => {
          const courseResult = firstRelation(row.course_results);
          const session = firstRelation(courseResult?.academic_sessions);
          const course = firstRelation(courseResult?.courses);
          const lecturer = firstRelation(courseResult?.lecturers);
          return {
            id: row.id,
            session: session?.name ?? "Unknown Session",
            semester: courseResult?.semester ?? "Unknown Semester",
            courseCode: course?.code ?? "N/A",
            courseTitle: course?.title ?? "Untitled Course",
            unit: Number(course?.unit ?? 0),
            lecturerName: lecturer?.full_name ?? "Unknown Lecturer",
          ca: Number(row.ca ?? 0),
          exam: Number(row.exam ?? 0),
          total: Number(row.total ?? 0),
          };
        });
        setResults(mappedResults);
      }

      const { data: regRows, error: regErr } = await supabase
        .from("course_registrations")
        .select("id, semester, created_at, academic_sessions(name), courses(code, title, unit)")
        .eq("student_id", mappedStudent.id)
        .order("created_at", { ascending: false });

      if (regErr) {
        setError((prev) => prev || regErr.message);
        setRegistrations([]);
      } else {
        const mappedRegistrations: RegistrationItem[] = ((regRows ?? []) as RegistrationRow[]).map((row) => {
          const session = firstRelation(row.academic_sessions);
          const course = firstRelation(row.courses);
          return {
            id: row.id,
            session: session?.name ?? "Unknown Session",
            semester: row.semester ?? "Unknown Semester",
            courseCode: course?.code ?? "N/A",
            courseTitle: course?.title ?? "Untitled Course",
            unit: Number(course?.unit ?? 0),
            createdAt: row.created_at,
          };
        });
        setRegistrations(mappedRegistrations);
      }

      setLoading(false);
    };

    load();
  }, [matricParam]);

  useEffect(() => {
    if (!student) return;
    setFullName(student.fullName);
    setMatric(student.matric);
    setDob(student.dob);
    setFaculty(student.faculty);
    setDepartment(student.department);
    setLevel(student.level);
    setPassportDataUrl(student.passportDataUrl);
    setIsLoginEnabled(student.isLoginEnabled);
    setIsCourseRegEnabled(student.isCourseRegEnabled);
  }, [student]);

  const facultyOptions = useMemo(() => structure.map((f) => f.name), [structure]);
  const departmentOptions = useMemo(() => {
    const fac = structure.find((f) => f.name === faculty);
    return (fac?.departments ?? []).map((d) => d.name);
  }, [structure, faculty]);
  const levelOptions = useMemo(() => ["100", "200", "300", "400", "500", "600"], []);

  useEffect(() => {
    if (department && !departmentOptions.includes(department)) {
      setDepartment(departmentOptions[0] ?? "");
    }
  }, [departmentOptions, department]);

  const handlePassportUpload = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert("Image too large. Please use max 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPassportDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const saveDetails = async () => {
    if (!student) return;
    const normalizedMatric = normalizeMatric(matric);
    const normalizedName = fullName.trim();

    if (!normalizedName) return alert("Please enter Student Full Name.");
    if (!normalizedMatric) return alert("Please enter Matric Number.");
    if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return alert("DOB must be a valid date.");
    if (!faculty) return alert("Select Faculty.");
    if (!department) return alert("Select Department.");
    if (!level) return alert("Select Level.");

    const selectedFaculty = structure.find((x) => x.name === faculty);
    const selectedDepartment = selectedFaculty?.departments.find((x) => x.name === department);
    if (!selectedFaculty || !selectedDepartment) {
      return alert("Selected faculty/department is invalid.");
    }

    if (normalizedMatric.toUpperCase() !== student.matric.toUpperCase()) {
      const { data: existing, error: existingErr } = await supabase
        .from("students")
        .select("id")
        .ilike("matric", normalizedMatric)
        .maybeSingle();
      if (existingErr) return alert(`Unable to validate matric uniqueness: ${existingErr.message}`);
      if (existing) return alert("A student with this matric number already exists.");
    }

    setSavingDetails(true);
    const { error: updateErr } = await supabase
      .from("students")
      .update({
        full_name: normalizedName,
        matric: normalizedMatric,
        dob,
        faculty_id: selectedFaculty.id,
        department_id: selectedDepartment.id,
        level,
        passport_url: passportDataUrl ?? null,
        is_login_enabled: isLoginEnabled,
        is_course_reg_enabled: isCourseRegEnabled,
      })
      .eq("id", student.id);
    setSavingDetails(false);

    if (updateErr) return alert(`Failed to update student details: ${updateErr.message}`);

    setStudent({
      ...student,
      fullName: normalizedName,
      matric: normalizedMatric,
      dob,
      faculty,
      department,
      level,
      passportDataUrl,
      isLoginEnabled,
      isCourseRegEnabled,
    });

    if (normalizedMatric !== matricParam) {
      router.replace(`/admin/students/${encodeURIComponent(normalizedMatric)}`);
    }
    alert("Student details updated successfully.");
  };

  const updateStudent = async (patch: Partial<StudentProfile>) => {
    if (!student) return;
    setSaving(true);
    const { error: updateErr } = await supabase
      .from("students")
      .update({
        is_login_enabled:
          patch.isLoginEnabled === undefined ? student.isLoginEnabled : patch.isLoginEnabled,
        is_course_reg_enabled:
          patch.isCourseRegEnabled === undefined ? student.isCourseRegEnabled : patch.isCourseRegEnabled,
      })
      .eq("id", student.id);
    setSaving(false);

    if (updateErr) {
      alert(`Failed to update student access: ${updateErr.message}`);
      return;
    }

    setStudent({ ...student, ...patch });
  };

  const removeRegistration = async (registrationId: string) => {
    const ok = window.confirm("Are you sure you want to unregister this course for the student?");
    if (!ok) return;
    const { error: deleteErr } = await supabase.from("course_registrations").delete().eq("id", registrationId);
    if (deleteErr) {
      alert(`Failed to unregister course: ${deleteErr.message}`);
      return;
    }
    setRegistrations((prev) => prev.filter((r) => r.id !== registrationId));
    alert("Course unregistered successfully.");
  };

  const semesterGroups = useMemo(() => {
    const map = new Map<string, SemesterGroup>();

    for (const reg of registrations) {
      const key = `${reg.session}__${reg.semester}`;
      const existing = map.get(key) ?? {
        key,
        session: reg.session,
        semester: reg.semester,
        registrations: [],
        results: [],
      };
      existing.registrations.push(reg);
      map.set(key, existing);
    }

    for (const res of results) {
      const key = `${res.session}__${res.semester}`;
      const existing = map.get(key) ?? {
        key,
        session: res.session,
        semester: res.semester,
        registrations: [],
        results: [],
      };
      existing.results.push(res);
      map.set(key, existing);
    }

    return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
  }, [registrations, results]);

  const print = () => window.print();

  if (loading) {
    return (
      <main className="min-h-screen bg-white p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <div className="border border-gray-300 rounded-2xl p-6 text-sm text-gray-700">
            Loading student profile...
          </div>
        </div>
      </main>
    );
  }

  if (!student) {
    return (
      <main className="min-h-screen bg-white p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
            <p className="text-sm text-gray-300">Admin Portal</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Student Profile</h1>
            <p className="text-sm text-gray-200 mt-2">
              {error ? error : `Student not found for matric: ${matricParam}`}
            </p>

            <div className="mt-4">
              <Link
                href="/admin/students/search"
                className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
              >
                <FaArrowLeft className="text-xs" />
                Back to Search
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm no-print">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Student Profile
              </h1>
              <p className="text-sm text-gray-200 mt-2">View full record and access control.</p>
            </div>

            <Link
              href="/admin/students/search"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Search
            </Link>
          </div>
        </div>

        {/* Profile summary */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="h-24 w-20 border border-gray-300 rounded-lg overflow-hidden bg-gray-50 flex items-center justify-center">
                {student.passportDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={student.passportDataUrl} alt="Passport" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[10px] text-gray-500 px-2 text-center">No photo</span>
                )}
              </div>

              <div>
                <p className="text-sm text-gray-600">Student</p>
                <h2 className="text-xl font-bold text-black">{student.fullName}</h2>
                <p className="text-sm text-gray-700 mt-1">
                  {student.matric} • {student.faculty} • {student.department} • {student.level} Level
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  DOB: {new Date(student.dob).toLocaleDateString("en-GB")} • Created:{" "}
                  {new Date(student.createdAt).toLocaleDateString("en-GB")}
                </p>
              </div>
            </div>

            {/* Access Control */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
              <label className="flex items-center justify-between gap-3 border border-gray-300 rounded-lg p-3">
                <div>
                  <p className="text-sm font-semibold text-black">Login Access</p>
                  <p className="text-xs text-gray-600">Allow student to login</p>
                </div>
                <input
                  type="checkbox"
                  checked={student.isLoginEnabled}
                  onChange={(e) => {
                    setIsLoginEnabled(e.target.checked);
                    updateStudent({ isLoginEnabled: e.target.checked });
                  }}
                  className="h-5 w-5"
                  disabled={saving}
                />
              </label>

              <label className="flex items-center justify-between gap-3 border border-gray-300 rounded-lg p-3">
                <div>
                  <p className="text-sm font-semibold text-black">Course Reg Access</p>
                  <p className="text-xs text-gray-600">Allow course registration</p>
                </div>
                <input
                  type="checkbox"
                  checked={student.isCourseRegEnabled}
                  onChange={(e) => {
                    setIsCourseRegEnabled(e.target.checked);
                    updateStudent({ isCourseRegEnabled: e.target.checked });
                  }}
                  className="h-5 w-5"
                  disabled={saving}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="border border-gray-300 rounded-2xl p-4 md:p-6 no-print">
          <h3 className="text-lg font-semibold text-black">Edit Student Details</h3>
          <p className="text-sm text-gray-700 mt-1">Update and save this student information to the database.</p>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="xl:col-span-2">
              <label className="block text-sm font-medium text-black mb-1.5">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Matric Number</label>
              <input
                value={matric}
                onChange={(e) => setMatric(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Date of Birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <CustomDropdown
              label="Faculty"
              value={faculty}
              options={facultyOptions}
              onChange={setFaculty}
              placeholder="Select faculty"
            />
            <CustomDropdown
              label="Department"
              value={department}
              options={departmentOptions}
              onChange={setDepartment}
              placeholder="Select department"
            />
            <CustomDropdown
              label="Level"
              value={level}
              options={levelOptions}
              onChange={setLevel}
              placeholder="Select level"
            />

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Passport Photo</label>
              <div className="flex items-center gap-3">
                <div className="h-20 w-16 border border-gray-300 rounded-lg overflow-hidden bg-gray-50 flex items-center justify-center">
                  {passportDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={passportDataUrl} alt="Passport" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-[10px] text-gray-500 px-2 text-center">No photo</span>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePassportUpload(e.target.files?.[0] ?? null)}
                  className="w-full text-sm"
                />
              </div>
            </div>
          </div>

          <div className="mt-4">
            <button type="button" onClick={saveDetails} className={buttonClass} disabled={savingDetails}>
              <span className="inline-flex items-center gap-2">
                <FaSave className="text-xs" />
                {savingDetails ? "Saving..." : "Save Student Details"}
              </span>
            </button>
          </div>
        </div>

        {error && (
          <div className="border border-red-200 bg-red-50 rounded-2xl p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-lg font-semibold text-black">Academic History</h3>
              <p className="text-sm text-gray-700 mt-1">
                Registrations and lecturer-uploaded results across all sessions and semesters.
              </p>
            </div>

            <button type="button" onClick={print} className={`${buttonClass} no-print`}>
              <span className="inline-flex items-center gap-2">
                <FaPrint className="text-xs" />
                Print
              </span>
            </button>
          </div>

          {semesterGroups.length === 0 ? (
            <div className="mt-4 border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
              No registrations or results found yet for this student.
            </div>
          ) : (
            <div className="mt-4 space-y-6">
              {semesterGroups.map((group) => {
                const unitTotal = group.results.reduce((sum, r) => sum + (Number(r.unit) || 0), 0);
                return (
                  <div key={group.key} className="border border-gray-200 rounded-xl overflow-hidden">
                    <div className="bg-gray-100 px-4 py-3">
                      <h4 className="font-semibold text-black">
                        {group.session} • {group.semester}
                      </h4>
                      <p className="text-xs text-gray-600 mt-1">
                        Registrations: {group.registrations.length} • Results: {group.results.length}
                      </p>
                    </div>

                    <div className="p-4 space-y-4">
                      <div>
                        <h5 className="text-sm font-semibold text-black">Registered Courses</h5>
                        {group.registrations.length === 0 ? (
                          <p className="text-sm text-gray-600 mt-2">No course registration record found.</p>
                        ) : (
                          <div className="mt-2 overflow-x-auto">
                            <table className="w-full min-w-[700px]">
                              <thead className="bg-gray-50">
                                <tr className="text-left text-sm text-black">
                                  <th className="px-3 py-2 font-semibold">Course</th>
                                  <th className="px-3 py-2 font-semibold">Title</th>
                                  <th className="px-3 py-2 font-semibold text-center">Unit</th>
                                  <th className="px-3 py-2 font-semibold text-right no-print">Action</th>
                                </tr>
                              </thead>
                              <tbody>
                                {group.registrations.map((reg) => (
                                  <tr key={reg.id} className="border-t border-gray-200 text-sm">
                                    <td className="px-3 py-2 font-medium text-black">{reg.courseCode}</td>
                                    <td className="px-3 py-2 text-black">{reg.courseTitle}</td>
                                    <td className="px-3 py-2 text-center text-black">{reg.unit}</td>
                                    <td className="px-3 py-2 text-right no-print">
                                      <button
                                        type="button"
                                        onClick={() => removeRegistration(reg.id)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black bg-black text-white text-xs hover:bg-gray-800 active:bg-white active:text-black transition"
                                      >
                                        <FaTrash className="text-[10px]" />
                                        Unregister
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      <div>
                        <h5 className="text-sm font-semibold text-black">Uploaded Results</h5>
                        {group.results.length === 0 ? (
                          <p className="text-sm text-gray-600 mt-2">No lecturer result uploaded yet.</p>
                        ) : (
                          <div className="mt-2 overflow-x-auto">
                            <table className="w-full min-w-[900px]">
                              <thead className="bg-gray-50">
                                <tr className="text-left text-sm text-black">
                                  <th className="px-3 py-2 font-semibold">Course</th>
                                  <th className="px-3 py-2 font-semibold">Title</th>
                                  <th className="px-3 py-2 font-semibold">Lecturer</th>
                                  <th className="px-3 py-2 font-semibold text-center">CA</th>
                                  <th className="px-3 py-2 font-semibold text-center">Exam</th>
                                  <th className="px-3 py-2 font-semibold text-center">Total</th>
                                  <th className="px-3 py-2 font-semibold text-center">Unit</th>
                                </tr>
                              </thead>
                              <tbody>
                                {group.results.map((res) => (
                                  <tr key={res.id} className="border-t border-gray-200 text-sm">
                                    <td className="px-3 py-2 font-medium text-black">{res.courseCode}</td>
                                    <td className="px-3 py-2 text-black">{res.courseTitle}</td>
                                    <td className="px-3 py-2 text-black">{res.lecturerName}</td>
                                    <td className="px-3 py-2 text-center text-black">{res.ca}</td>
                                    <td className="px-3 py-2 text-center text-black">{res.exam}</td>
                                    <td className="px-3 py-2 text-center font-semibold text-black">{res.total}</td>
                                    <td className="px-3 py-2 text-center text-black">{res.unit}</td>
                                  </tr>
                                ))}
                                <tr className="border-t-2 border-black bg-gray-50 text-sm">
                                  <td colSpan={6} className="px-3 py-2 text-right font-semibold text-black">
                                    Total Units (Uploaded Results)
                                  </td>
                                  <td className="px-3 py-2 text-center font-semibold text-black">{unitTotal}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <style jsx global>{`
          @media print {
            .no-print {
              display: none !important;
            }
            body {
              background: white !important;
            }
          }
        `}</style>
      </div>
    </main>
  );
}