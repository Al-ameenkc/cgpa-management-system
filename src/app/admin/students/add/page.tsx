"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaCheck, FaChevronDown, FaPlus } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type Faculty = { id: string; name: string; departments: { id: string; name: string }[] };

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

function normalizeMatric(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "");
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

export default function AdminAddStudentPage() {
  const [structure, setStructure] = useState<Faculty[]>([]);

  // form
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
    const loadStructure = async () => {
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

      const parsed: Faculty[] = (facultyRows ?? []).map((f) => ({
        id: f.id,
        name: f.name,
        departments: deptMap.get(f.id) ?? [],
      }));

      setStructure(parsed);
      setFaculty(parsed[0]?.name ?? "");
      setDepartment(parsed[0]?.departments?.[0]?.name ?? "");
    };

    loadStructure();
  }, []);

  const facultyOptions = useMemo(() => structure.map((f) => f.name), [structure]);

  const departmentOptions = useMemo(() => {
    const fac = structure.find((f) => f.name === faculty);
    return (fac?.departments ?? []).map((d) => d.name);
  }, [structure, faculty]);

  useEffect(() => {
    if (!departmentOptions.includes(department)) setDepartment(departmentOptions[0] ?? "");
  }, [departmentOptions, department]);

  const levelOptions = useMemo(() => ["100", "200", "300", "400"], []);

  const handlePassportUpload = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }
    // keep it small-ish
    if (file.size > 2 * 1024 * 1024) {
      alert("Image too large. Please use max 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setPassportDataUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const addStudent = async () => {
    const n = fullName.trim();
    const m = normalizeMatric(matric);
    const d = dob.trim();

    if (!n) return alert("Please enter Student Full Name.");
    if (!m) return alert("Please enter Matric Number.");
    if (!d) return alert("Please select Date of Birth.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return alert("DOB must be a valid date.");
    if (!faculty) return alert("Select Faculty.");
    if (!department) return alert("Select Department.");
    if (!level) return alert("Select Level.");

    const selectedFaculty = structure.find((x) => x.name === faculty);
    const selectedDepartment = selectedFaculty?.departments.find((x) => x.name === department);
    if (!selectedFaculty || !selectedDepartment) {
      return alert("Selected faculty/department is invalid.");
    }

    const { data: existing, error: existingErr } = await supabase
      .from("students")
      .select("id")
      .ilike("matric", m)
      .maybeSingle();
    if (existingErr) {
      return alert(`Unable to validate student uniqueness: ${existingErr.message}`);
    }
    if (existing) {
      return alert("A student with this matric number already exists.");
    }

    const { error: insertErr } = await supabase.from("students").insert({
      full_name: n,
      matric: m,
      dob: d,
      faculty_id: selectedFaculty.id,
      department_id: selectedDepartment.id,
      level,
      passport_url: passportDataUrl ?? null,
      is_login_enabled: isLoginEnabled,
      is_course_reg_enabled: isCourseRegEnabled,
    });
    if (insertErr) {
      return alert(`Unable to add student: ${insertErr.message}`);
    }

    // keep context but clear identity fields
    setFullName("");
    setMatric("");
    setDob("");
    setPassportDataUrl(undefined);
    setIsLoginEnabled(true);
    setIsCourseRegEnabled(true);

    alert("Student added successfully.");
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Add Student</h1>
              <p className="text-sm text-gray-200 mt-2">
                Create a student profile (used for login and registration access).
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

        {/* Form */}
        <div className="border border-gray-300 rounded-2xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Student Details</h2>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="xl:col-span-2">
              <label className="block text-sm font-medium text-black mb-1.5">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Al Ameen Mustapha"
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Matric Number</label>
              <input
                value={matric}
                onChange={(e) => setMatric(e.target.value)}
                placeholder="MIUSTD2022001"
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
              <p className="text-xs text-gray-500 mt-1">Spaces removed automatically.</p>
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

            <div className="xl:col-span-1">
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
              <p className="text-xs text-gray-500 mt-1">Max 2MB.</p>
            </div>
          </div>

          {/* Access controls */}
          <div className="mt-6 border border-gray-300 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-black">Access Control</h3>
            <p className="text-xs text-gray-600 mt-1">
              You can allow/deny student login or course registration.
            </p>

            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex items-center justify-between gap-3 border border-gray-300 rounded-lg p-3">
                <div>
                  <p className="text-sm font-semibold text-black">Login Access</p>
                  <p className="text-xs text-gray-600">Can the student login?</p>
                </div>
                <input
                  type="checkbox"
                  checked={isLoginEnabled}
                  onChange={(e) => setIsLoginEnabled(e.target.checked)}
                  className="h-5 w-5"
                />
              </label>

              <label className="flex items-center justify-between gap-3 border border-gray-300 rounded-lg p-3">
                <div>
                  <p className="text-sm font-semibold text-black">Course Registration Access</p>
                  <p className="text-xs text-gray-600">Can the student register courses?</p>
                </div>
                <input
                  type="checkbox"
                  checked={isCourseRegEnabled}
                  onChange={(e) => setIsCourseRegEnabled(e.target.checked)}
                  className="h-5 w-5"
                />
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={addStudent} className={buttonClass}>
              <span className="inline-flex items-center gap-2">
                <FaPlus className="text-xs" />
                Add Student
              </span>
            </button>

            <Link
              href="/admin/students/search"
              className="px-4 py-2 rounded-lg border border-black bg-white text-black text-sm hover:bg-gray-100 active:bg-black active:text-white transition"
            >
              Go to Search
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}