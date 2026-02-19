"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

type OrderItem = {
  id: string;
  qty: number;
  priceCrc: number;
  product?: { id: string; name: string; priceCrc: number };
};

type Order = {
  id: string;
  number: string;
  status: string;
  totalCrc: number;
  createdAt: string;
  store?: { id: string; name: string; address?: string; phone?: string };
  user?: { email: string; name?: string } | null;
  items: OrderItem[];
};

const STATUS_OPTIONS = ["PENDING", "PAID", "READY", "PICKED_UP", "CANCELLED"] as const;

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const { token, user } = useAuth();
  const role = user?.role;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function load() {
    if (!id) return;

    setLoading(true);
    setErrorMsg(null);

    if (!token) {
      router.push(`/login?next=${encodeURIComponent(`/orders/${id}`)}`);
      return;
    }

    try {
      const res = await fetch(`http://localhost:3000/orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err?.message ?? `Error cargando orden (${res.status})`);
        setOrder(null);
        return;
      }

      const data = await res.json();
      setOrder({
        ...data,
        items: Array.isArray(data?.items) ? data.items : [],
        store: data?.store ?? undefined,
      });
    } catch {
      setErrorMsg("No se pudo conectar al API (¿backend apagado?)");
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token]);

  async function changeStatus(next: string) {
    if (!token || !order) return;

    setSaving(true);
    try {
      const res = await fetch(`http://localhost:3000/orders/${order.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: next }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err?.message ?? "No se pudo cambiar el estado");
        return;
      }

      await load(); // refrescar
    } finally {
      setSaving(false);
    }
  }

  const canManage = role === "WORKSHOP" || role === "SUPER_ADMIN";

  return (
    <main className="p-10">
      <Link href="/orders" className="underline text-sm">
        ← Volver a órdenes
      </Link>

      {loading ? (
        <p className="mt-6">Cargando detalle...</p>
      ) : errorMsg ? (
        <div className="mt-6 border rounded p-4">
          <div className="font-bold">No se pudo cargar la orden</div>
          <div className="text-sm text-gray-600 mt-1">{errorMsg}</div>
        </div>
      ) : !order ? (
        <p className="mt-6">Orden no encontrada.</p>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4 mt-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">Orden {order.number}</h1>

              <div className="text-sm text-gray-600">
                Tienda: <b>{order.store?.name ?? "—"}</b>
              </div>

              {(role === "WORKSHOP" || role === "SUPER_ADMIN") && (
                <div className="text-sm text-gray-600">
                  Cliente: <b>{order.user?.email ?? "—"}</b>
                </div>
              )}

              <div className="text-sm text-gray-600">
                Estado: <b>{order.status}</b>
              </div>
              <div className="text-sm text-gray-600">
                Fecha: <b>{new Date(order.createdAt).toLocaleString("es-CR")}</b>
              </div>
            </div>

            {canManage && (
              <div className="border rounded-lg p-3 min-w-[220px]">
                <div className="text-xs text-gray-500 mb-1">Cambiar estado</div>
                <select
                  className="w-full border rounded p-2 bg-transparent"
                  value={order.status}
                  disabled={saving}
                  onChange={(e) => changeStatus(e.target.value)}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                {saving && <div className="text-xs text-gray-500 mt-2">Guardando...</div>}
              </div>
            )}
          </div>

          <div className="space-y-4 mt-6">
            {order.items.length === 0 ? (
              <p>No hay items en esta orden.</p>
            ) : (
              order.items.map((it) => (
                <div key={it.id} className="border rounded-lg p-4 flex justify-between">
                  <div>
                    <div className="font-bold">{it.product?.name ?? "Producto"}</div>
                    <div className="text-sm text-gray-600">Cantidad: {it.qty}</div>
                    <div className="text-sm text-gray-600">₡ {it.priceCrc.toLocaleString("es-CR")}</div>
                  </div>

                  <div className="font-bold">₡ {(it.priceCrc * it.qty).toLocaleString("es-CR")}</div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 flex justify-end font-bold text-lg">
            Total: ₡ {order.totalCrc.toLocaleString("es-CR")}
          </div>
        </>
      )}
    </main>
  );
}
