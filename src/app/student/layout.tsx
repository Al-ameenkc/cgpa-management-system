"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

type StudentLayoutProps = {
  children: ReactNode;
};

export default function StudentLayout({ children }: StudentLayoutProps) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const verifyStudentSession = async () => {
      const raw = localStorage.getItem("studentProfile");
      if (!raw) {
        router.replace("/student-login");
        setChecked(true);
        return;
      }

      let matric = "";
      try {
        const parsed = JSON.parse(raw) as { matric?: string };
        matric = String(parsed?.matric ?? "").trim();
      } catch {
        localStorage.removeItem("studentProfile");
        router.replace("/student-login");
        setChecked(true);
        return;
      }

      if (!matric) {
        localStorage.removeItem("studentProfile");
        router.replace("/student-login");
        setChecked(true);
        return;
      }

      const { data, error } = await supabase
        .from("students")
        .select("matric, is_login_enabled")
        .ilike("matric", matric)
        .maybeSingle<{ matric: string; is_login_enabled: boolean }>();

      if (error || !data || !data.is_login_enabled) {
        localStorage.removeItem("studentProfile");
        router.replace("/student-login");
        setChecked(true);
        return;
      }

      setChecked(true);
    };

    verifyStudentSession();
  }, [router]);

  if (!checked) return null;
  return <>{children}</>;
}
