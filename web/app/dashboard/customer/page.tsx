"use client";

import Link from "next/link";
import { useAuth } from "@/app/context/AuthContext";

export default function CustomerHome() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Panel de cliente</h1>
        <p className="text-sm text-gray-400 mt-1">
          Bienvenido{user?.name ? `, ${user.name}` : ""}. Aquí podés ver tus órdenes.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/dashboard/customer/orders"
          className="border rounded-2xl p-5 hover:shadow-lg transition bg-black/20"
        >
          <div className="font-semibold">Mis órdenes</div>
          <div className="text-sm text-gray-400 mt-1">
            Ver historial, estado y detalles.
          </div>
        </Link>

        <Link
          href="/"
          className="border rounded-2xl p-5 hover:shadow-lg transition"
        >
          <div className="font-semibold">Seguir comprando</div>
          <div className="text-sm text-gray-400 mt-1">
            Ir a tiendas y catálogo.
          </div>
        </Link>
      </div>
    </div>
  );
}
