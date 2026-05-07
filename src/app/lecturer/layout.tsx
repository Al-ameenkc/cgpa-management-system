"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

type LecturerLayoutProps = {
  children: ReactNode;
};

export default function LecturerLayout({ children }: LecturerLayoutProps) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const verifyLecturerSession = async () => {
      const raw = localStorage.getItem("lecturerProfile");
      if (!raw) {
        router.replace("/lecturer-login");
        setChecked(true);
        return;
      }

      let username = "";
      try {
        const parsed = JSON.parse(raw) as { username?: string };
        username = String(parsed?.username ?? "").trim();
      } catch {
        localStorage.removeItem("lecturerProfile");
        router.replace("/lecturer-login");
        setChecked(true);
        return;
      }

      if (!username) {
        localStorage.removeItem("lecturerProfile");
        router.replace("/lecturer-login");
        setChecked(true);
        return;
      }

      const { data, error } = await supabase
        .from("lecturers")
        .select("username")
        .ilike("username", username)
        .maybeSingle<{ username: string }>();

      if (error || !data) {
        localStorage.removeItem("lecturerProfile");
        router.replace("/lecturer-login");
        setChecked(true);
        return;
      }

      setChecked(true);
    };

    verifyLecturerSession();
  }, [router]);

  if (!checked) return null;
  return <>{children}</>;
}
