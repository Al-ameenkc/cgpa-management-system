import Link from "next/link";
import { FaUserGraduate, FaChalkboardTeacher } from "react-icons/fa";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white rounded-2xl shadow-xl overflow-hidden border border-black">
        {/* Left side */}
        <div className="bg-black text-white p-8 md:p-10 flex flex-col justify-center">
          <div>
            <p className="text-sm uppercase tracking-widest text-gray-300">
              MIU Results Portal
            </p>
            <h1 className="mt-3 text-3xl md:text-4xl font-bold leading-tight">
              Student Result
              <br />
              Management System
            </h1>
            <p className="mt-4 text-gray-300 text-sm md:text-base">
              Access your portal to register courses, upload results, and view
              academic performance.
            </p>
          </div>
        </div>

        {/* Right side */}
        <div className="p-8 md:p-10 bg-white">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-black">Login</h2>
            <p className="text-sm text-gray-600 mt-1">
              Choose your portal to continue
            </p>
          </div>

          <div className="space-y-4">
            <Link
              href="/student-login"
              className="group flex items-center gap-4 rounded-xl border border-gray-300 p-4 hover:border-black hover:bg-gray-100 transition"
            >
              <div className="h-12 w-12 rounded-lg bg-black text-white flex items-center justify-center">
                <FaUserGraduate className="text-xl" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-black">Student Login</p>
                <p className="text-sm text-gray-600">
                  Login with Matric Number and Date of Birth
                </p>
              </div>
            </Link>

            <Link
              href="/lecturer-login"
              className="group flex items-center gap-4 rounded-xl border border-gray-300 p-4 hover:border-black hover:bg-gray-100 transition"
            >
              <div className="h-12 w-12 rounded-lg bg-black text-white flex items-center justify-center">
                <FaChalkboardTeacher className="text-xl" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-black">Lecturer Login</p>
                <p className="text-sm text-gray-600">
                  Login with Username and Password
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
