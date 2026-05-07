"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaPlus, FaTrash, FaChevronDown, FaCheck, FaEye, FaEyeSlash } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type Faculty = { id: string; name: string; departments: { id: string; name: string }[] };

type Lecturer = {
  id: string;
  name: string;
  username: string;
  password: string;
  faculty: string;
  department: string;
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

export default function AdminLecturersPage() {
  const [structure, setStructure] = useState<Faculty[]>([]);
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);

  // form
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [faculty, setFaculty] = useState("");
  const [department, setDepartment] = useState("");

  // search
  const [query, setQuery] = useState("");

  // row password visibility
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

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

    const { data: lecturerRows } = await supabase
      .from("lecturers")
      .select("id, full_name, username, password_hash, created_at, faculties(name), departments(name)")
      .order("created_at", { ascending: false });

    const mapped: Lecturer[] = (lecturerRows ?? []).map((l: any) => ({
      id: l.id,
      name: l.full_name,
      username: l.username,
      password: l.password_hash ?? "",
      faculty: l.faculties?.name ?? "",
      department: l.departments?.name ?? "",
      createdAt: l.created_at,
    }));
    setLecturers(mapped);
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
    if (!departmentOptions.includes(department)) {
      setDepartment(departmentOptions[0] ?? "");
    }
  }, [departmentOptions, department]);

  const filteredLecturers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lecturers;
    return lecturers.filter((l) => {
      return (
        l.name.toLowerCase().includes(q) ||
        l.username.toLowerCase().includes(q) ||
        l.faculty.toLowerCase().includes(q) ||
        l.department.toLowerCase().includes(q)
      );
    });
  }, [lecturers, query]);

  const saveLecturer = async () => {
    const n = name.trim();
    const u = username.trim();
    const p = password;
    const f = faculty.trim();
    const d = department.trim();

    if (!n) return alert("Please enter Lecturer Name.");
    if (!u) return alert("Please enter Username.");
    if (!p || p.length < 4) return alert("Password must be at least 4 characters.");
    if (!f) return alert("Please select Faculty.");
    if (!d) return alert("Please select Department.");

    const selectedFaculty = structure.find((x) => x.name === f);
    const selectedDepartment = selectedFaculty?.departments.find((x) => x.name === d);
    if (!selectedFaculty || !selectedDepartment) {
      return alert("Selected faculty/department is invalid.");
    }

    const { error: insertErr } = await supabase.from("lecturers").insert({
      full_name: n,
      username: u,
      password_hash: p,
      faculty_id: selectedFaculty.id,
      department_id: selectedDepartment.id,
    });
    if (insertErr) {
      return alert(`Unable to save lecturer: ${insertErr.message}`);
    }

    setName("");
    setUsername("");
    setPassword("");
    setShowCreatePassword(false);
    await load();
  };

  const deleteLecturer = async (id: string) => {
    const lec = lecturers.find((l) => l.id === id);
    if (!lec) return;

    const ok = confirm(`Delete lecturer "${lec.name}" (${lec.username})?`);
    if (!ok) return;
    const { error: delErr } = await supabase.from("lecturers").delete().eq("id", id);
    if (delErr) {
      return alert(`Unable to delete lecturer: ${delErr.message}`);
    }
    await load();
  };

  const toggleRowPassword = (id: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Manage Lecturers</h1>
              <p className="text-sm text-gray-200 mt-2">
                Save lecturers. They can login using the username/password you create.
              </p>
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

        {/* Save Lecturer */}
        <div className="border border-gray-300 rounded-xl p-4 md:p-6">
          <h2 className="text-lg font-semibold text-black">Save Lecturer</h2>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Full Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dr. Musa Ibrahim"
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Username</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. LECT001"
                className="w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
              />
              <p className="text-xs text-gray-500 mt-1">Saved exactly as entered.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showCreatePassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Set password"
                  className="w-full rounded-xl border border-gray-300 px-3 py-3 pr-10 text-black outline-none focus:border-black"
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-black"
                  aria-label="Toggle password visibility"
                >
                  {showCreatePassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Min 4 characters.</p>
            </div>

            <CustomDropdown label="Faculty" value={faculty} options={facultyOptions} onChange={setFaculty} />
            <CustomDropdown label="Department" value={department} options={departmentOptions} onChange={setDepartment} />

            <div className="md:col-span-2 xl:col-span-4">
              <button type="button" onClick={saveLecturer} className={buttonClass}>
                <span className="inline-flex items-center gap-2">
                  <FaPlus className="text-xs" />
                  Save Lecturer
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
              placeholder="Search lecturers by name, username, faculty, department..."
              className="flex-1 w-full rounded-xl border border-gray-300 px-3 py-3 text-black outline-none focus:border-black"
            />
            <div className="text-sm text-gray-700">
              Showing <span className="font-semibold text-black">{filteredLecturers.length}</span> of{" "}
              <span className="font-semibold text-black">{lecturers.length}</span>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="border border-gray-300 rounded-xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Lecturers</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1300px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Username</th>
                  <th className="px-4 py-3 font-semibold">Password</th>
                  <th className="px-4 py-3 font-semibold">Faculty</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredLecturers.map((l) => {
                  const show = Boolean(visiblePasswords[l.id]);
                  return (
                    <tr key={l.id} className="border-t border-gray-200">
                      <td className="px-4 py-3 text-sm">
                        <Link
                          href={`/admin/lecturers/${encodeURIComponent(l.username)}`}
                          className="font-semibold text-black hover:underline"
                        >
                          {l.name}
                        </Link>
                      </td>

                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{l.username}</td>

                      <td className="px-4 py-3 text-sm text-gray-900">
                        <div className="flex items-center gap-2">
                          <span className="font-mono">{show ? l.password : "••••••••"}</span>
                          <button
                            type="button"
                            onClick={() => toggleRowPassword(l.id)}
                            className="text-gray-600 hover:text-black"
                            title={show ? "Hide password" : "Show password"}
                          >
                            {show ? <FaEyeSlash /> : <FaEye />}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-sm text-gray-900">{l.faculty}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{l.department}</td>

                      <td className="px-4 py-3 text-sm text-gray-700">
                        {new Date(l.createdAt).toLocaleDateString("en-GB")}
                      </td>

                      <td className="px-4 py-3 text-sm text-right">
                        <button
                          type="button"
                          onClick={() => deleteLecturer(l.id)}
                          className="border border-black bg-black text-white px-3 py-2 rounded-lg text-xs hover:bg-gray-800 active:bg-white active:text-black transition"
                        >
                          <span className="inline-flex items-center gap-2">
                            <FaTrash className="text-[10px]" />
                            Delete
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {filteredLecturers.length === 0 && (
                  <tr className="border-t border-gray-200">
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-600">
                      No lecturers found.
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