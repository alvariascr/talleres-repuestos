"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export default function CartPage() {
  const { items, setQty, removeItem, clear, totalCrc } = useCart();
  const { isLoggedIn, token } = useAuth(); // ✅ usamos auth
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  async function checkout() {
    if (items.length === 0) return;

    // ✅ validación: por ahora 1 tienda por orden
    const uniqueStores = new Set(items.map((i) => i.storeId));
    if (uniqueStores.size > 1) {
      alert("Por ahora el carrito solo permite productos de una misma tienda.");
      return;
    }

    const storeId = items[0].storeId;

    const body = {
      storeId,
      items: items.map((i) => ({
        productId: i.id,
        qty: i.qty,
      })),
    };

    try {
      setSubmitting(true);

      const res = await fetch("http://localhost:3000/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`, // ✅ ahora sí viaja el token
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err?.message ?? "Error creando la orden");
        return;
      }

      const order = await res.json();
      clear();
      router.push(`/order-success?number=${encodeURIComponent(order.number)}`);
    } finally {
      setSubmitting(false);
    }
  }

  function handleCheckoutClick() {
    // 🔐 si no está logueado, lo mando a login y regreso a /cart
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent("/cart")}`);
      return;
    }
    checkout();
  }

  return (
    <main className="p-10">
      <Link href="/" className="underline text-sm">
        ← Volver a tiendas
      </Link>

      <h1 className="text-3xl font-bold mt-4 mb-6">Carrito</h1>

      {items.length === 0 ? (
        <p>No hay productos en el carrito.</p>
      ) : (
        <>
          <div className="grid gap-4">
            {items.map((it) => (
              <div
                key={it.id}
                className="p-4 border rounded-lg flex items-center justify-between"
              >
                <div>
                  <div className="font-bold">{it.name}</div>
                  <div className="text-sm text-gray-600">
                    ₡ {it.priceCrc.toLocaleString("es-CR")} c/u
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    className="px-3 py-1 border rounded"
                    onClick={() => setQty(it.id, it.qty - 1)}
                  >
                    -
                  </button>

                  <span className="min-w-[24px] text-center">{it.qty}</span>

                  <button
                    className="px-3 py-1 border rounded"
                    onClick={() => setQty(it.id, it.qty + 1)}
                  >
                    +
                  </button>

                  <button
                    className="px-3 py-1 border rounded text-red-600"
                    onClick={() => removeItem(it.id)}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 border rounded-lg">
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span>₡ {totalCrc.toLocaleString("es-CR")}</span>
            </div>

            {/* 🔐 BOTÓN PROTEGIDO */}
            <button
              className="mt-4 w-full bg-black text-white py-2 rounded disabled:opacity-50"
              onClick={handleCheckoutClick}
              disabled={submitting}
              title={!isLoggedIn ? "Inicia sesión para continuar" : ""}
            >
              {submitting
                ? "Procesando..."
                : !isLoggedIn
                ? "Inicia sesión para continuar"
                : "Continuar a pago"}
            </button>

            <button className="mt-2 w-full border py-2 rounded" onClick={clear}>
              Vaciar carrito
            </button>
          </div>
        </>
      )}
    </main>
  );
}
