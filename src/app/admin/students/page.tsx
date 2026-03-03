"use client";

import Link from "next/link";
import { FaArrowLeft, FaUserPlus, FaSearch, FaIdCard } from "react-icons/fa";

const buttonClass =
  "px-4 py-2 rounded-lg bg-black text-white text-sm border border-black hover:bg-gray-800 active:bg-white active:text-black transition";

export default function AdminStudentsHomePage() {
  return (
    <main className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-black border border-black rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-gray-300">Admin Portal</p>
              <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                Student Management
              </h1>
              <p className="text-sm text-gray-200 mt-2">
                Add students, search records, manage access, and view full student profiles.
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

        {/* Navigation cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-gray-300 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-black text-white flex items-center justify-center">
                <FaUserPlus />
              </div>
              <div>
                <p className="font-semibold text-black">Add Students</p>
                <p className="text-xs text-gray-600">Create new student profiles</p>
              </div>
            </div>

            <Link href="/admin/students/add" className={`${buttonClass} inline-block mt-4`}>
              Open
            </Link>
          </div>

          <div className="border border-gray-300 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-black text-white flex items-center justify-center">
                <FaSearch />
              </div>
              <div>
                <p className="font-semibold text-black">Search Students</p>
                <p className="text-xs text-gray-600">Search + filters + open profile</p>
              </div>
            </div>

            <Link href="/admin/students/search" className={`${buttonClass} inline-block mt-4`}>
              Open
            </Link>
          </div>

          <div className="border border-gray-300 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-black text-white flex items-center justify-center">
                <FaIdCard />
              </div>
              <div>
                <p className="font-semibold text-black">Open Sample Profile</p>
                <p className="text-xs text-gray-600">Preview the student profile layout</p>
              </div>
            </div>

            <Link
              href="/admin/students/MIUSTD2022532"
              className={`${buttonClass} inline-block mt-4`}
            >
              Open
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}