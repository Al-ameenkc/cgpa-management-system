"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

type RequestItem = {
  id: string;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  course_result_id: string;
  lecturers: { username: string; full_name: string } | null;
  course_results: { courses: { code: string; title: string } | null; semester: string; academic_sessions: { name: string } | null } | null;
};

type RequestItemRow = {
  id: string;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  course_result_id: string;
  lecturers: { username: string; full_name: string }[] | { username: string; full_name: string } | null;
  course_results:
    | {
        courses: { code: string; title: string }[] | { code: string; title: string } | null;
        semester: string;
        academic_sessions: { name: string }[] | { name: string } | null;
      }[]
    | {
        courses: { code: string; title: string }[] | { code: string; title: string } | null;
        semester: string;
        academic_sessions: { name: string }[] | { name: string } | null;
      }
    | null;
};

const buttonClass =
  "px-3 py-2 rounded-lg bg-black text-white text-xs border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

export default function AdminNotificationsPage() {
  const [items, setItems] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("result_edit_requests")
      .select(
        "id, reason, status, created_at, course_result_id, lecturers(username, full_name), course_results(semester, academic_sessions(name), courses(code, title))"
      )
      .order("created_at", { ascending: false });
    const rows = (data ?? []) as RequestItemRow[];
    const normalized = rows.map((row) => {
      const lecturer = Array.isArray(row.lecturers) ? row.lecturers[0] ?? null : row.lecturers;
      const courseResult = Array.isArray(row.course_results) ? row.course_results[0] ?? null : row.course_results;
      const course = courseResult
        ? Array.isArray(courseResult.courses)
          ? courseResult.courses[0] ?? null
          : courseResult.courses
        : null;
      const session = courseResult
        ? Array.isArray(courseResult.academic_sessions)
          ? courseResult.academic_sessions[0] ?? null
          : courseResult.academic_sessions
        : null;

      return {
        id: row.id,
        reason: row.reason,
        status: row.status,
        created_at: row.created_at,
        course_result_id: row.course_result_id,
        lecturers: lecturer,
        course_results: courseResult
          ? {
              courses: course,
              semester: courseResult.semester,
              academic_sessions: session,
            }
          : null,
      } satisfies RequestItem;
    });
    setItems(normalized);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const approve = async (item: RequestItem) => {
    await supabase.from("course_results").update({ edit_unlocked: true }).eq("id", item.course_result_id);
    await supabase
      .from("result_edit_requests")
      .update({ status: "approved", resolved_at: new Date().toISOString() })
      .eq("id", item.id);
    await load();
  };

  const reject = async (item: RequestItem) => {
    await supabase
      .from("result_edit_requests")
      .update({ status: "rejected", resolved_at: new Date().toISOString() })
      .eq("id", item.id);
    await load();
  };

  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">Notifications</h1>
              <p className="text-sm text-gray-200 mt-2">Result edit requests from lecturers.</p>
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

        <div className="border border-gray-300 rounded-2xl overflow-hidden">
          <div className="bg-black text-white px-4 py-3">
            <h2 className="font-semibold">Edit Requests</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead className="bg-gray-100">
                <tr className="text-left text-sm text-black">
                  <th className="px-4 py-3 font-semibold">Lecturer</th>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Session/Semester</th>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr className="border-t border-gray-200">
                    <td className="px-4 py-8 text-sm text-gray-700 text-center" colSpan={6}>
                      Loading notifications...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr className="border-t border-gray-200">
                    <td className="px-4 py-8 text-sm text-gray-700 text-center" colSpan={6}>
                      No notifications yet.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="border-t border-gray-200">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {(item.lecturers?.full_name ?? "Unknown")} ({item.lecturers?.username ?? "—"})
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {(item.course_results?.courses?.code ?? "N/A")} - {(item.course_results?.courses?.title ?? "Untitled")}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {(item.course_results?.academic_sessions?.name ?? "—")} • {(item.course_results?.semester ?? "—")}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">{item.reason ?? "No reason provided."}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 capitalize">{item.status}</td>
                      <td className="px-4 py-3 text-sm text-right">
                        {item.status === "pending" ? (
                          <div className="inline-flex gap-2">
                            <button type="button" className={buttonClass} onClick={() => approve(item)}>
                              Approve
                            </button>
                            <button type="button" className={buttonClass} onClick={() => reject(item)}>
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-600">Resolved</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
