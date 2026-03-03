"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaPlus, FaTrash, FaChevronDown, FaCheck } from "react-icons/fa";

type Faculty = {
  id: string;
  name: string;
  departments: string[];
};

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

const smallButtonClass =
  "px-3 py-1.5 rounded-lg bg-black text-white text-xs border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

const STORAGE_KEY = "miu_structure_faculties_v1";

const defaultFaculties: Faculty[] = [
  {
    id: "FAC-COMPUTING",
    name: "Computing",
    departments: ["Cyber Security", "Computer Science", "Software Engineering"],
  },
  {
    id: "FAC-SCIENCE",
    name: "Science",
    departments: ["Biotechnology", "Physics with Electronics", "Industrial Chemistry"],
  },
  {
    id: "FAC-MANAGEMENT",
    name: "Management",
    departments: [
      "Accounting",
      "Public Administration",
      "Economics",
      "Banking and Finance",
      "Entrepreneurship",
    ],
  },
  {
    id: "FAC-LAW",
    name: "Law",
    departments: ["Law"],
  },
];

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

  const [newFacultyName, setNewFacultyName] = useState("");
  const [selectedFacultyName, setSelectedFacultyName] = useState<string>("");
  const [newDepartmentName, setNewDepartmentName] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Faculty[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFaculties(parsed);
          setSelectedFacultyName(parsed[0]?.name ?? "");
          return;
        }
      } catch {}
    }

    setFaculties(defaultFaculties);
    setSelectedFacultyName(defaultFaculties[0].name);
  }, []);

  useEffect(() => {
    if (faculties.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(faculties));
    }
  }, [faculties]);

  const facultyNames = useMemo(() => faculties.map((f) => f.name), [faculties]);

  const addFaculty = () => {
    const name = newFacultyName.trim();
    if (!name) {
      alert("Please enter a faculty name.");
      return;
    }

    const id = slugId(name);

    if (faculties.some((f) => f.id === id || f.name.toLowerCase() === name.toLowerCase())) {
      alert("This faculty already exists.");
      return;
    }

    const updated: Faculty[] = [...faculties, { id, name, departments: [] }];
    setFaculties(updated);
    setNewFacultyName("");
    setSelectedFacultyName(name);
    setExpanded((prev) => ({ ...prev, [id]: true }));
  };

  const deleteFaculty = (id: string) => {
    const faculty = faculties.find((f) => f.id === id);
    if (!faculty) return;

    const ok = confirm(`Delete faculty "${faculty.name}"? This will also remove its departments.`);
    if (!ok) return;

    const updated = faculties.filter((f) => f.id !== id);
    setFaculties(updated);

    if (selectedFacultyName === faculty.name) {
      setSelectedFacultyName(updated[0]?.name ?? "");
    }
  };

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const addDepartment = () => {
    const dept = newDepartmentName.trim();
    if (!dept) {
      alert("Please enter a department name.");
      return;
    }
    if (!selectedFacultyName) {
      alert("Please select a faculty first.");
      return;
    }

    setFaculties((prev) =>
      prev.map((f) => {
        if (f.name !== selectedFacultyName) return f;

        const exists = f.departments.some((d) => d.toLowerCase() === dept.toLowerCase());
        if (exists) {
          alert("This department already exists in the selected faculty.");
          return f;
        }

        return { ...f, departments: [...f.departments, dept].sort() };
      })
    );

    // expand selected faculty
    const selectedFaculty = faculties.find((f) => f.name === selectedFacultyName);
    if (selectedFaculty) setExpanded((prev) => ({ ...prev, [selectedFaculty.id]: true }));

    setNewDepartmentName("");
  };

  const deleteDepartment = (facultyId: string, deptName: string) => {
    const ok = confirm(`Delete department "${deptName}"?`);
    if (!ok) return;

    setFaculties((prev) =>
      prev.map((f) => {
        if (f.id !== facultyId) return f;
        return { ...f, departments: f.departments.filter((d) => d !== deptName) };
      })
    );
  };

  const resetToDefault = () => {
    const ok = confirm("Reset structure to default MIU faculties and departments?");
    if (!ok) return;
    setFaculties(defaultFaculties);
    setSelectedFacultyName(defaultFaculties[0].name);
    setExpanded({});
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultFaculties));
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
            <p className="text-xs text-gray-600 mt-1">Reset to default structure if needed</p>

            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" onClick={resetToDefault} className={buttonClass}>
                Reset to Default
              </button>
              <Link href="/admin/dashboard" className={buttonClass}>
                Done
              </Link>
            </div>

            <p className="text-xs text-gray-500 mt-3">
              Note: This is frontend demo. Later we will connect it to the database.
            </p>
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
                              key={`${f.id}-${d}`}
                              className="flex items-center gap-2 border border-gray-300 bg-white rounded-lg px-3 py-2"
                            >
                              <span className="text-sm text-gray-900">{d}</span>
                              <button
                                type="button"
                                onClick={() => deleteDepartment(f.id, d)}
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

            {faculties.length === 0 && (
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