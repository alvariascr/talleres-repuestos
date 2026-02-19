"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";

type Order = {
  id: string;
  number: string;
  status: string;
  totalCrc: number;
  createdAt: string;
  store?: { name: string } | null;
  items: { qty: number }[];
  user?: { email: string; name?: string } | null; // 👈 para WORKSHOP/ADMIN
};

function statusBadgeClass(status: string) {
  const s = status?.toUpperCase();

  if (s === "PENDING") return "bg-yellow-500/15 text-yellow-300 border-yellow-500/30";
  if (s === "PAID" || s === "READY" || s === "PICKED_UP" || s === "DONE")
    return "bg-green-500/15 text-green-300 border-green-500/30";
  if (s === "CANCELLED") return "bg-red-500/15 text-red-300 border-red-500/30";

  return "bg-gray-500/15 text-gray-300 border-gray-500/30";
}

export default function OrdersPage() {
  const router = useRouter();
  const { token, user } = useAuth(); // token + user (role)
  const role = user?.role;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      router.push("/login?next=/orders");
      return;
    }

    setLoading(true);
    fetch("http://localhost:3000/orders", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => setOrders(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, [token, router]);

  const title =
    role === "WORKSHOP"
      ? "Órdenes de mi tienda"
      : role === "SUPER_ADMIN"
        ? "Todas las órdenes"
        : "Mis órdenes";

  return (
    <main className="p-10">
      <Link href="/" className="underline text-sm">
        ← Volver a tiendas
      </Link>

      <h1 className="text-3xl font-bold mt-4 mb-6">{title}</h1>

      {loading ? (
        <p>Cargando...</p>
      ) : orders.length === 0 ? (
        <p>No hay órdenes todavía.</p>
      ) : (
        <div className="grid gap-4">
          {orders.map((o) => {
            const itemsCount = o.items?.reduce((a, it) => a + (it.qty ?? 0), 0) ?? 0;

            return (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className="block border rounded-lg p-4 hover:shadow-lg transition"
              >
                <div className="flex justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3">
                      <div className="font-bold">{o.number}</div>

                      <span className={`text-xs font-semibold px-2 py-1 rounded-full border ${statusBadgeClass(o.status)}`}>
                        {o.status}
                      </span>
                    </div>

                    <div className="text-sm text-gray-600">
                      {new Date(o.createdAt).toLocaleString("es-CR")} · {o.store?.name ?? "Tienda"}
                    </div>

                    <div className="text-sm text-gray-600">Items: {itemsCount}</div>

                    {(role === "WORKSHOP" || role === "SUPER_ADMIN") && (
                      <div className="text-sm text-gray-600">
                        Cliente: <b>{o.user?.email ?? "—"}</b>
                      </div>
                    )}
                  </div>

                  <div className="font-bold whitespace-nowrap">
                    ₡ {o.totalCrc.toLocaleString("es-CR")}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
