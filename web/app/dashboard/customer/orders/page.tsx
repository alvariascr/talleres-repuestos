"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

type Order = {
  id: string;
  number: string;
  status: string;
  totalCrc: number;
  createdAt: string;
  store: { id: string; name: string } | null;
  items: { qty: number }[];
};

function statusBadge(status: string) {
  const s = (status || "").toUpperCase();

  if (s === "PENDING") return "bg-yellow-500/15 text-yellow-300 border-yellow-500/30";
  if (s === "PAID") return "bg-blue-500/15 text-blue-300 border-blue-500/30";
  if (s === "READY") return "bg-purple-500/15 text-purple-300 border-purple-500/30";
  if (s === "PICKED_UP" || s === "COMPLETED") return "bg-green-500/15 text-green-300 border-green-500/30";
  if (s === "CANCELLED" || s === "CANCELED") return "bg-red-500/15 text-red-300 border-red-500/30";

  return "bg-gray-500/15 text-gray-300 border-gray-500/30";
}

function SkeletonRow() {
  return (
    <div className="border rounded-2xl p-4 animate-pulse">
      <div className="flex justify-between gap-4">
        <div className="space-y-2 w-full">
          <div className="h-4 w-40 bg-white/10 rounded" />
          <div className="h-3 w-64 bg-white/10 rounded" />
          <div className="h-3 w-28 bg-white/10 rounded" />
        </div>
        <div className="h-4 w-20 bg-white/10 rounded" />
      </div>
    </div>
  );
}

export default function CustomerOrdersPage() {
  const router = useRouter();
  const { token, user, isLoggedIn } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // UI state
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    if (!isLoggedIn || !token) {
      router.push("/login?next=/dashboard/customer/orders");
      return;
    }

    async function load() {
      setLoading(true);
      setErrorMsg(null);

      try {
        const res = await fetch("http://localhost:3000/orders", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          setErrorMsg(err?.message ?? `Error cargando órdenes (${res.status})`);
          setOrders([]);
          return;
        }

        const data = await res.json();
        setOrders(Array.isArray(data) ? data : []);
      } catch {
        setErrorMsg("No se pudo conectar al API (¿backend apagado?)");
        setOrders([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [isLoggedIn, token, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesQ =
        !q ||
        o.number?.toLowerCase().includes(q) ||
        o.store?.name?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "ALL" || (o.status || "").toUpperCase() === statusFilter;

      return matchesQ && matchesStatus;
    });
  }, [orders, query, statusFilter]);

  const statusOptions = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => set.add((o.status || "").toUpperCase()));
    return ["ALL", ...Array.from(set).filter(Boolean)];
  }, [orders]);

  return (
    <main className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm text-gray-400">
            <Link className="underline" href="/dashboard/customer">
              ← Panel cliente
            </Link>
          </div>

          <h1 className="text-3xl font-bold mt-2">Mis órdenes</h1>
          <p className="text-sm text-gray-400 mt-1">
            {user?.email ? <>Sesión: <span className="text-gray-200">{user.email}</span></> : null}
          </p>
        </div>

        <Link
          href="/"
          className="border rounded-xl px-4 py-2 text-sm hover:bg-white/5 transition"
        >
          Seguir comprando
        </Link>
      </div>

      {/* Controls */}
      <div className="border rounded-2xl p-4 bg-black/20">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por número o tienda (ej: TR-123456 o Repuestos CR)..."
              className="w-full border rounded-xl p-3 bg-transparent outline-none focus:ring-2 focus:ring-white/20"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full border rounded-xl p-3 bg-transparent outline-none"
          >
            {statusOptions.map((s) => (
              <option key={s} value={s} className="bg-black">
                {s === "ALL" ? "Todos los estados" : s}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-gray-400 mt-3 flex items-center justify-between">
          <span>
            Mostrando <b className="text-gray-200">{filtered.length}</b> de{" "}
            <b className="text-gray-200">{orders.length}</b>
          </span>

          {query || statusFilter !== "ALL" ? (
            <button
              className="underline"
              onClick={() => {
                setQuery("");
                setStatusFilter("ALL");
              }}
            >
              Limpiar filtros
            </button>
          ) : null}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid gap-3">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : errorMsg ? (
        <div className="border rounded-2xl p-4">
          <div className="font-bold">No se pudieron cargar tus órdenes</div>
          <div className="text-sm text-gray-400 mt-1">{errorMsg}</div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="border rounded-2xl p-8 text-center">
          <div className="text-xl font-semibold">No hay órdenes para mostrar</div>
          <div className="text-sm text-gray-400 mt-2">
            {orders.length === 0
              ? "Todavía no has comprado nada."
              : "No hay resultados con los filtros actuales."}
          </div>

          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/"
              className="bg-white text-black rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Ir a tiendas
            </Link>
            {orders.length > 0 ? (
              <button
                className="border rounded-xl px-4 py-2 text-sm hover:bg-white/5 transition"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("ALL");
                }}
              >
                Limpiar filtros
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((o) => {
            const itemsCount = (o.items || []).reduce((a, it) => a + (it.qty || 0), 0);

            return (
              <Link
                key={o.id}
                href={`/orders/${o.id}`} // reutilizamos tu detalle actual
                className="block border rounded-2xl p-4 hover:shadow-lg hover:bg-white/5 transition"
              >
                <div className="flex justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="font-bold">{o.number}</div>
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded-full border ${statusBadge(
                          o.status
                        )}`}
                      >
                        {o.status}
                      </span>
                    </div>

                    <div className="text-sm text-gray-400 mt-1">
                      {new Date(o.createdAt).toLocaleString("es-CR")} ·{" "}
                      <span className="text-gray-200">{o.store?.name ?? "Tienda"}</span>
                    </div>

                    <div className="text-sm text-gray-400 mt-1">
                      Items: <span className="text-gray-200 font-semibold">{itemsCount}</span>
                    </div>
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
