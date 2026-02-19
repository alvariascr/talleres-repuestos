"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

type Props = {
  allow: Array<"CUSTOMER" | "WORKSHOP" | "SUPER_ADMIN">;
  children: React.ReactNode;
};

export default function RoleGate({ allow, children }: Props) {
  const { token, user, isLoggedIn } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // 1) si no está logueado → login con return
    if (!isLoggedIn || !token || !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    // 2) si está logueado pero no tiene rol permitido → lo mandamos al dashboard
    if (!allow.includes(user.role as any)) {
      router.replace("/dashboard");
      return;
    }
  }, [isLoggedIn, token, user, router, pathname, allow]);

  // while loading / redirecting
  if (!isLoggedIn || !token || !user) {
    return <div className="p-10">Cargando...</div>;
  }

  if (!allow.includes(user.role as any)) {
    return <div className="p-10">Redirigiendo...</div>;
  }

  return <>{children}</>;
}
