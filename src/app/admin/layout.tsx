"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type AdminLayoutProps = {
  children: React.ReactNode;
};

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const isLoginRoute = pathname === "/admin/login";
    const raw = localStorage.getItem("adminSession");
    const hasSession = Boolean(raw);

    if (!isLoginRoute && !hasSession) {
      router.replace("/admin/login");
      setChecked(true);
      return;
    }

    if (isLoginRoute && hasSession) {
      router.replace("/admin/dashboard");
      setChecked(true);
      return;
    }

    setChecked(true);
  }, [pathname, router]);

  if (!checked) return null;
  return <>{children}</>;
}
