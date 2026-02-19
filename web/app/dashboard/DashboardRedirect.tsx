"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

export default function DashboardRedirect() {
  const { isLoggedIn, user, token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoggedIn || !token || !user) {
      router.replace("/login?next=/dashboard");
      return;
    }

    if (user.role === "CUSTOMER") router.replace("/dashboard/customer");
    else if (user.role === "WORKSHOP") router.replace("/dashboard/workshop");
    else if (user.role === "SUPER_ADMIN") router.replace("/dashboard/admin");
    else router.replace("/");
  }, [isLoggedIn, user, token, router]);

  return <div className="p-10">Entrando a tu panel...</div>;
}
