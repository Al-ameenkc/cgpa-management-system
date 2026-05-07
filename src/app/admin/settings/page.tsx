"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type SessionRow = { id: string; name: string; is_active: boolean };

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

export default function AdminSettingsPage() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("2nd Semester");
  const [promoteStudents, setPromoteStudents] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const semesterOptions = useMemo(() => ["1st Semester", "2nd Semester", "Summer"], []);

  useEffect(() => {
    const load = async () => {
      setMessage("");
      const { data: sessionRows } = await supabase
        .from("academic_sessions")
        .select("id, name, is_active")
        .order("name", { ascending: false });

      const parsed = (sessionRows ?? []) as SessionRow[];
      setSessions(parsed);

      // Try global settings first; fallback to active session.
      const { data: settingsRow } = await supabase
        .from("system_settings")
        .select("current_semester, current_session_id")
        .eq("id", 1)
        .maybeSingle();

      const fallbackSession = parsed.find((s) => s.is_active) ?? parsed[0];
      setSelectedSessionId(settingsRow?.current_session_id ?? fallbackSession?.id ?? "");
      setSelectedSemester(settingsRow?.current_semester ?? "2nd Semester");
    };

    load();
  }, []);

  const selectedSessionName = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId)?.name ?? "Not selected",
    [sessions, selectedSessionId]
  );

  const saveSettings = async () => {
    if (!selectedSessionId) {
      alert("Please select an academic session.");
      return;
    }
    if (!semesterOptions.includes(selectedSemester)) {
      alert("Please select a valid semester.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { data: previousSettings } = await supabase
      .from("system_settings")
      .select("current_session_id")
      .eq("id", 1)
      .maybeSingle();
    const previousSessionId = previousSettings?.current_session_id ?? "";
    const sessionChanged = previousSessionId && previousSessionId !== selectedSessionId;

    const { error: upsertSettingsErr } = await supabase
      .from("system_settings")
      .upsert(
        {
          id: 1,
          current_session_id: selectedSessionId,
          current_semester: selectedSemester,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (upsertSettingsErr) {
      setSaving(false);
      alert(`Unable to save settings: ${upsertSettingsErr.message}`);
      return;
    }

    await supabase.from("academic_sessions").update({ is_active: false }).neq("id", selectedSessionId);
    await supabase.from("academic_sessions").update({ is_active: true }).eq("id", selectedSessionId);

    if (sessionChanged && promoteStudents) {
      await supabase.from("students").update({ level: "200" }).eq("level", "100");
      await supabase.from("students").update({ level: "300" }).eq("level", "200");
      await supabase.from("students").update({ level: "400" }).eq("level", "300");
      await supabase.from("students").update({ level: "500" }).eq("level", "400");
      await supabase.from("students").update({ level: "600" }).eq("level", "500");
      setMessage("Settings saved and students promoted for the new session.");
    } else {
      setMessage("Settings saved successfully.");
    }

    setSaving(false);
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Admin Settings</h1>
              <p className="text-sm text-gray-200 mt-2">
                Control the current academic session and semester used across student and lecturer portals.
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

        <div className="border border-gray-300 rounded-2xl p-4 md:p-6 space-y-4">
          <h2 className="text-lg font-semibold text-black">Academic Timeline Control</h2>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">Current Session</label>
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-black outline-none focus:border-black"
            >
              <option value="">Select session</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">Current Semester</label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-black outline-none focus:border-black"
            >
              {semesterOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center justify-between gap-3 border border-gray-300 rounded-xl p-3">
            <div>
              <p className="text-sm font-semibold text-black">Promote Student Levels on Session Change</p>
              <p className="text-xs text-gray-600">
                If session changes, move 100→200, 200→300, ... 500→600 automatically.
              </p>
            </div>
            <input
              type="checkbox"
              checked={promoteStudents}
              onChange={(e) => setPromoteStudents(e.target.checked)}
              className="h-5 w-5"
            />
          </label>

          <div className="text-sm text-gray-700">
            Current selection: <span className="font-semibold text-black">{selectedSessionName}</span> •{" "}
            <span className="font-semibold text-black">{selectedSemester}</span>
          </div>

          {message && <div className="border border-gray-300 rounded-xl p-3 text-sm text-black">{message}</div>}

          <div>
            <button type="button" onClick={saveSettings} className={buttonClass} disabled={saving}>
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

