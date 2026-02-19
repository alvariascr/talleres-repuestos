"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCart } from "@/app/context/CartContext";
import { useAuth } from "@/app/context/AuthContext";
import { useRouter } from "next/navigation";

type Store = { id: string; name: string; address: string; phone?: string };
type Product = { id: string; name: string; priceCrc: number; stock: number; imageUrl?: string };

type StoreWithProducts = Store & { products: Product[] };

export default function FeedPage() {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  const { addItem, count } = useCart();

  const [query, setQuery] = useState("");
  const [data, setData] = useState<StoreWithProducts[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);

      const storesRes = await fetch("http://localhost:3000/stores");
      const stores = (await storesRes.json()) as Store[];

      const withProducts = await Promise.all(
        (stores || []).map(async (s) => {
          const prodsRes = await fetch(`http://localhost:3000/stores/${s.id}/products`);
          const prods = (await prodsRes.json()) as Product[];
          return { ...s, products: Array.isArray(prods) ? prods : [] };
        }),
      );

      setData(withProducts);
      setLoading(false);
    }

    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;

    return data
      .map((s) => ({
        ...s,
        products: s.products.filter((p) =>
          p.name.toLowerCase().includes(q) || s.name.toLowerCase().includes(q),
        ),
      }))
      .filter((s) => s.name.toLowerCase().includes(q) || s.products.length > 0);
  }, [data, query]);

  function onAdd(storeId: string, p: Product) {
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent("/feed")}`);
      return;
    }
    addItem({ id: p.id, name: p.name, priceCrc: p.priceCrc, storeId });
  }

  return (
    <main className="p-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Repuestos CR</h1>
          <p className="text-sm text-gray-400">Encontrá productos por tienda (tipo Uber Eats)</p>
        </div>

        <Link
          href="/cart"
          className="relative border rounded-xl px-4 py-2 text-sm hover:bg-white/5 transition"
        >
          Carrito
          <span className="ml-2 inline-flex items-center justify-center min-w-[22px] h-[22px] px-2 rounded-full bg-white text-black text-xs font-bold">
            {count}
          </span>
        </Link>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar tienda o producto (ej: batería, aceite, heredia...)"
        className="w-full border rounded-xl p-3 bg-transparent outline-none focus:ring-2 focus:ring-white/20"
      />

      {loading ? (
        <p>Cargando feed...</p>
      ) : (
        <div className="grid gap-6">
          {filtered.map((s) => (
            <section key={s.id} className="border rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xl font-bold">{s.name}</div>
                  <div className="text-sm text-gray-400">{s.address}</div>
                </div>

                <Link
                  href={`/stores/${s.id}`}
                  className="border rounded-xl px-3 py-2 text-sm hover:bg-white/5 transition"
                >
                  Ver tienda →
                </Link>
              </div>

              {s.products.length === 0 ? (
                <p className="text-sm text-gray-400 mt-4">Sin productos para mostrar.</p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {s.products.slice(0, 6).map((p) => (
                    <div key={p.id} className="border rounded-xl p-4 hover:bg-white/5 transition">
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-sm text-gray-400 mt-1">
                        ₡ {p.priceCrc.toLocaleString("es-CR")} · Stock: {p.stock}
                      </div>

                      <button
                        className="mt-3 w-full bg-black text-white py-2 rounded disabled:opacity-40"
                        disabled={p.stock <= 0}
                        onClick={() => onAdd(s.id, p)}
                      >
                        {p.stock <= 0 ? "Sin stock" : isLoggedIn ? "Agregar" : "Iniciar sesión para comprar"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
