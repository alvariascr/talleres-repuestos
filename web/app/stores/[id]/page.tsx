"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/app/context/CartContext";
import { useAuth } from "@/app/context/AuthContext";

type Product = {
  id: string;
  name: string;
  priceCrc: number;
  stock: number;
};

export default function StoreProductsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const storeId = params.id;

  const { addItem, count } = useCart();
  const { isLoggedIn } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});
  const [cartPulse, setCartPulse] = useState(false);

  useEffect(() => {
    if (!storeId) return;

    setLoading(true);
    fetch(`http://localhost:3000/stores/${storeId}/products`)
      .then((res) => res.json())
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, [storeId]);

  function handleAdd(p: Product) {
    // 🔐 si no hay sesión, lo mando a login y vuelvo a esta tienda
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent(`/stores/${storeId}`)}`);
      return;
    }

    addItem({
      id: p.id,
      name: p.name,
      priceCrc: p.priceCrc,
      storeId,
    });

    setAddedMap((prev) => ({ ...prev, [p.id]: true }));
    setTimeout(() => setAddedMap((prev) => ({ ...prev, [p.id]: false })), 1200);

    setCartPulse(true);
    setTimeout(() => setCartPulse(false), 250);
  }

  return (
    <main className="p-10">
      <div className="flex items-center justify-between">
        <Link href="/" className="underline text-sm">
          ← Volver a tiendas
        </Link>

        <Link
          href="/cart"
          className={`relative px-4 py-2 rounded-lg bg-black text-white text-sm hover:opacity-90 transition
            ${cartPulse ? "scale-105" : "scale-100"}`}
        >
          Ver carrito
          <span className="ml-2 inline-flex items-center justify-center min-w-[22px] h-[22px] px-2 rounded-full bg-white text-black text-xs font-bold">
            {count}
          </span>
        </Link>
      </div>

      <h1 className="text-3xl font-bold mt-4 mb-6">Catálogo</h1>

      {loading ? (
        <p>Cargando productos...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => {
            const added = !!addedMap[p.id];
            const noStock = p.stock <= 0;

            // ✅ Solo deshabilitamos si NO hay stock o si está en estado "agregado" momentáneo
            const disabled = noStock || added;

            return (
              <div key={p.id} className="p-4 border rounded-lg shadow">
                <h3 className="text-lg font-bold">{p.name}</h3>

                <p className="text-gray-600">
                  ₡ {p.priceCrc.toLocaleString("es-CR")}
                </p>

                <p className="text-gray-600">Stock: {p.stock}</p>

                <button
                  onClick={() => handleAdd(p)}
                  disabled={disabled}
                  className={`mt-3 w-full py-2 rounded transition-all duration-200
                    ${
                      noStock
                        ? "bg-gray-800 text-gray-300 cursor-not-allowed"
                        : added
                        ? "bg-green-600 text-white"
                        : isLoggedIn
                        ? "bg-black text-white hover:opacity-90"
                        : "bg-gray-700 text-white hover:bg-gray-600"
                    }`}
                  title={
                    !isLoggedIn && !noStock
                      ? "Inicia sesión para comprar"
                      : ""
                  }
                >
                  {noStock
                    ? "Sin stock"
                    : added
                    ? "✓ Agregado"
                    : isLoggedIn
                    ? "Agregar al carrito"
                    : "Inicia sesión para comprar"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
