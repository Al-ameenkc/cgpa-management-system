"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaPlus, FaTrash, FaChevronDown, FaCheck } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type Faculty = {
  id: string;
  name: string;
  departments: { id: string; name: string }[];
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

const smallButtonClass =
  "px-3 py-1.5 rounded-lg bg-black text-white text-xs border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

function slugId(name: string) {
  return `FAC-${name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}`;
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

export default function AdminStructurePage() {
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newFacultyName, setNewFacultyName] = useState("");
  const [selectedFacultyName, setSelectedFacultyName] = useState<string>("");
  const [newDepartmentName, setNewDepartmentName] = useState("");

  const loadStructure = async () => {
    setLoading(true);
    setError("");

    const { data: facultyRows, error: facultyErr } = await supabase
      .from("faculties")
      .select("id, name")
      .order("name", { ascending: true });

    if (facultyErr) {
      setError("Unable to load faculties from database.");
      setLoading(false);
      return;
    }

    const { data: deptRows, error: deptErr } = await supabase
      .from("departments")
      .select("id, name, faculty_id")
      .order("name", { ascending: true });

    if (deptErr) {
      setError("Unable to load departments from database.");
      setLoading(false);
      return;
    }

    const deptMap = new Map<string, { id: string; name: string }[]>();
    for (const d of deptRows ?? []) {
      const list = deptMap.get(d.faculty_id) ?? [];
      list.push({ id: d.id, name: d.name });
      deptMap.set(d.faculty_id, list);
    }

    const next = (facultyRows ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      departments: deptMap.get(f.id) ?? [],
    }));

    setFaculties(next);
    setSelectedFacultyName((prev) =>
      prev && next.some((f) => f.name === prev) ? prev : next[0]?.name ?? ""
    );
    setLoading(false);
  };

  useEffect(() => {
    loadStructure();
  }, []);

  const facultyNames = useMemo(() => faculties.map((f) => f.name), [faculties]);

  const addFaculty = async () => {
    const name = newFacultyName.trim();
    if (!name) {
      alert("Please enter a faculty name.");
      return;
    }

    const { error: insertErr } = await supabase
      .from("faculties")
      .insert({ code: slugId(name), name });

    if (insertErr) {
      alert(`Unable to add faculty: ${insertErr.message}`);
      return;
    }

    setNewFacultyName("");
    await loadStructure();
    setSelectedFacultyName(name);
  };

  const deleteFaculty = async (id: string) => {
    const faculty = faculties.find((f) => f.id === id);
    if (!faculty) return;

    const ok = confirm(`Delete faculty "${faculty.name}"? This will also remove its departments.`);
    if (!ok) return;
    const { error: delErr } = await supabase.from("faculties").delete().eq("id", id);
    if (delErr) {
      alert(`Unable to delete faculty: ${delErr.message}`);
      return;
    }
    await loadStructure();
  };

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const addDepartment = async () => {
    const dept = newDepartmentName.trim();
    if (!dept) {
      alert("Please enter a department name.");
      return;
    }
    if (!selectedFacultyName) {
      alert("Please select a faculty first.");
      return;
    }

    const selectedFaculty = faculties.find((f) => f.name === selectedFacultyName);
    if (!selectedFaculty) return;

    const { error: insertErr } = await supabase
      .from("departments")
      .insert({ faculty_id: selectedFaculty.id, name: dept });

    if (insertErr) {
      alert(`Unable to add department: ${insertErr.message}`);
      return;
    }

    setExpanded((prev) => ({ ...prev, [selectedFaculty.id]: true }));
    setNewDepartmentName("");
    await loadStructure();
  };

  const deleteDepartment = async (deptId: string, deptName: string) => {
    const ok = confirm(`Delete department "${deptName}"?`);
    if (!ok) return;
    const { error: delErr } = await supabase.from("departments").delete().eq("id", deptId);
    if (delErr) {
      alert(`Unable to delete department: ${delErr.message}`);
      return;
    }
    await loadStructure();
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                University Structure
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                Manage faculties and departments (frontend demo with local storage).
              </p>
            </div>

            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-2 border border-white bg-white text-black px-4 py-2 rounded-lg text-sm hover:bg-gray-200 active:bg-black active:text-white active:border-white transition"
            >
              <FaArrowLeft className="text-xs" />
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Actions row */}
        {error && (
          <div className="border border-red-200 bg-red-50 rounded-xl p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Add Faculty */}
          <div className="border border-gray-300 rounded-xl p-4 md:p-5">
            <h2 className="text-lg font-semibold text-black">Add Faculty</h2>
            <p className="text-xs text-gray-600 mt-1">Example: Computing, Law</p>

            <div className="mt-3 flex gap-2">
              <input
                value={newFacultyName}
                onChange={(e) => setNewFacultyName(e.target.value)}
                placeholder="Faculty name"
                className="flex-1 rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
              <button type="button" onClick={addFaculty} className={buttonClass}>
                <span className="inline-flex items-center gap-2">
                  <FaPlus className="text-xs" />
                  Add
                </span>
              </button>
            </div>
          </div>

          {/* Add Department */}
          <div className="border border-gray-300 rounded-xl p-4 md:p-5">
            <h2 className="text-lg font-semibold text-black">Add Department</h2>
            <p className="text-xs text-gray-600 mt-1">Add a department under a faculty</p>

            <div className="mt-3 space-y-3">
              <CustomDropdown
                label="Select Faculty"
                value={selectedFacultyName}
                options={facultyNames}
                onChange={setSelectedFacultyName}
                placeholder="Select faculty"
              />

              <div className="flex gap-2">
                <input
                  value={newDepartmentName}
                  onChange={(e) => setNewDepartmentName(e.target.value)}
                  placeholder="Department name"
                  className="flex-1 rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
                />
                <button type="button" onClick={addDepartment} className={buttonClass}>
                  <span className="inline-flex items-center gap-2">
                    <FaPlus className="text-xs" />
                    Add
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Utilities */}
          <div className="border border-gray-300 rounded-xl p-4 md:p-5">
            <h2 className="text-lg font-semibold text-black">Utilities</h2>
            <p className="text-xs text-gray-600 mt-1">Go back when you are done</p>

            <div className="mt-3 flex flex-wrap gap-3">
              <Link href="/admin/dashboard" className={buttonClass}>
                Done
              </Link>
            </div>
          </div>
        </div>

        {/* Faculties list */}
        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3 flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 className="font-semibold">Faculties & Departments</h2>
              <p className="text-xs text-gray-300 mt-1">Click a faculty to expand departments</p>
            </div>

            <div className="text-xs text-gray-300">
              Total Faculties:{" "}
              <span className="font-semibold text-white">{faculties.length}</span>
            </div>
          </div>

          <div className="p-4 space-y-3">
            {loading && (
              <div className="border border-gray-300 rounded-xl p-6 text-center text-sm text-gray-600">
                Loading structure...
              </div>
            )}
            {faculties.map((f) => {
              const isOpen = Boolean(expanded[f.id]);
              return (
                <div key={f.id} className="border border-gray-300 rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between gap-3 p-4 bg-white">
                    <button type="button" onClick={() => toggleExpand(f.id)} className="text-left flex-1">
                      <p className="text-sm font-semibold text-black">{f.name}</p>
                      <p className="text-xs text-gray-600 mt-1">
                        Departments:{" "}
                        <span className="font-semibold text-black">{f.departments.length}</span>
                        {isOpen ? " • Expanded" : " • Collapsed"}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteFaculty(f.id)}
                      className="border border-black bg-black text-white px-3 py-2 rounded-lg text-xs hover:bg-gray-800 active:bg-white active:text-black transition"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FaTrash className="text-[10px]" />
                        Delete
                      </span>
                    </button>
                  </div>

                  {isOpen && (
                    <div className="border-t border-gray-200 bg-gray-50 p-4">
                      {f.departments.length === 0 ? (
                        <p className="text-sm text-gray-600">No departments yet.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {f.departments.map((d) => (
                            <div
                              key={`${f.id}-${d.id}`}
                              className="flex items-center gap-2 border border-gray-300 bg-white rounded-lg px-3 py-2"
                            >
                              <span className="text-sm text-gray-900">{d.name}</span>
                              <button
                                type="button"
                                onClick={() => deleteDepartment(d.id, d.name)}
                                className={smallButtonClass}
                                title="Delete department"
                              >
                                <FaTrash className="text-[10px]" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {!loading && faculties.length === 0 && (
              <div className="border border-gray-300 rounded-xl p-6 text-center text-sm text-gray-600">
                No faculty added yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}