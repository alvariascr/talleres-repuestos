"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { getToken } from "@/app/lib/auth";

type Product = {
  id: string;
  name: string;
  priceCrc: number;
  stock: number;
  sku?: string | null;
  imageUrl?: string | null;
  active: boolean;
  createdAt: string;
};

async function uploadImage(productId: string, file: File) {
  const token = getToken();
  if (!token) throw new Error("No token");

  const fd = new FormData();
  fd.append("file", file);

  const res = await fetch(`http://localhost:3000/products/${productId}/image`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message ?? "No se pudo subir imagen");
  }

  return res.json();
}

function fmtCRC(n: number) {
  return `₡ ${n.toLocaleString("es-CR")}`;
}

export default function WorkshopProductsPage() {
  const router = useRouter();
  const { token, user, isLoggedIn } = useAuth();

  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);

  // modal create/edit
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter(
      (p) =>
        (p.name ?? "").toLowerCase().includes(s) ||
        (p.sku ?? "").toLowerCase().includes(s)
    );
  }, [items, q]);

  async function load() {
    setLoading(true);
    setError(null);

    if (!isLoggedIn || !token) {
      router.push("/login?next=" + encodeURIComponent("/workshop/products"));
      return;
    }
    if (user?.role !== "WORKSHOP") {
      router.push("/"); // fuera del panel
      return;
    }

    try {
      const res = await fetch("http://localhost:3000/products/workshop", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err?.message ?? `Error (${res.status})`);
        setItems([]);
        return;
      }

      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setError("No se pudo conectar al API");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, isLoggedIn]);

  async function onDisable(id: string) {
    if (!token) return;
    const ok = confirm(
      "¿Desactivar este producto? (No se borrará, solo quedará inactivo)"
    );
    if (!ok) return;

    const res = await fetch(`http://localhost:3000/products/workshop/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err?.message ?? "No se pudo desactivar");
      return;
    }

    await load();
  }

  return (
    <main className="p-10 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link href="/" className="underline text-sm">
            ← Volver al marketplace
          </Link>
          <h1 className="text-3xl font-bold mt-3">Panel Taller · Productos</h1>
          <p className="text-sm text-gray-600 mt-1">
            Gestioná inventario y stock. (Solo usuario WORKSHOP)
          </p>
        </div>

        <button
          className="px-4 py-2 rounded-lg bg-black text-white hover:opacity-90"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          + Nuevo producto
        </button>
      </div>

      <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <input
          className="border rounded-lg px-3 py-2 w-full sm:w-[360px] bg-transparent"
          placeholder="Buscar por nombre o SKU..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <button className="border rounded-lg px-3 py-2" onClick={load}>
          Refrescar
        </button>
      </div>

      {loading ? (
        <p className="mt-6">Cargando inventario...</p>
      ) : error ? (
        <div className="mt-6 border rounded-lg p-4">
          <div className="font-bold">Error</div>
          <div className="text-sm text-gray-600 mt-1">{error}</div>
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-6">No hay productos.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="border rounded-xl p-4 shadow-sm hover:shadow transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-bold text-lg">{p.name}</div>
                  <div className="text-sm text-gray-600 mt-1">
                    {p.sku ? (
                      <>
                        SKU: <b>{p.sku}</b> ·{" "}
                      </>
                    ) : null}
                    Estado:{" "}
                    <span
                      className={`font-semibold ${
                        p.active ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {p.active ? "ACTIVO" : "INACTIVO"}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-bold">{fmtCRC(p.priceCrc)}</div>
                  <div
                    className={`text-sm mt-1 ${
                      p.stock <= 3 ? "text-red-600" : "text-gray-600"
                    }`}
                  >
                    Stock: <b>{p.stock}</b>
                  </div>
                </div>
              </div>

              {p.imageUrl ? (
                // ojo: esto es demo, después lo mejoramos con Next Image
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="mt-3 w-full h-40 object-cover rounded-lg border"
                />
              ) : (
                <div className="mt-3 w-full h-40 rounded-lg border bg-gray-50 flex items-center justify-center text-gray-400">
                  Sin imagen
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  className="flex-1 border rounded-lg px-3 py-2 hover:bg-gray-50"
                  onClick={() => {
                    setEditing(p);
                    setOpen(true);
                  }}
                >
                  Editar
                </button>

                <button
                  className="flex-1 border rounded-lg px-3 py-2 text-red-600 hover:bg-red-50"
                  onClick={() => onDisable(p.id)}
                  disabled={!p.active}
                >
                  Desactivar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {open && (
        <ProductModal
          token={token!}
          editing={editing}
          onClose={() => setOpen(false)}
          onSaved={async () => {
            setOpen(false);
            await load(); // recarga productos al cerrar/guardar
          }}
        />
      )}
    </main>
  );
}

function ProductModal({
  token,
  editing,
  onClose,
  onSaved,
}: {
  token: string;
  editing: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [sku, setSku] = useState(editing?.sku ?? "");
  const [imageUrl, setImageUrl] = useState(editing?.imageUrl ?? "");
  const [priceCrc, setPriceCrc] = useState<number>(editing?.priceCrc ?? 0);
  const [stock, setStock] = useState<number>(editing?.stock ?? 0);
  const [saving, setSaving] = useState(false);

  // ✅ NUEVO: estado para subida de imagen
  const [uploading, setUploading] = useState(false);

  // ✅ NUEVO: manejar subida de imagen
  async function handleImageUpload(file: File) {
    if (!editing) {
      alert("Primero debes guardar el producto antes de subir imagen");
      return;
    }

    setUploading(true);
    try {
      await uploadImage(editing.id, file);
      await onSaved(); // recarga productos y cierra modal (por tu onSaved actual)
    } catch (err: any) {
      alert(err?.message ?? "Error subiendo imagen");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!name.trim()) return alert("Nombre requerido");
    if (!priceCrc || priceCrc <= 0) return alert("Precio inválido");
    if (stock < 0) return alert("Stock inválido");

    setSaving(true);
    try {
      const isEdit = !!editing;
      const url = isEdit
        ? `http://localhost:3000/products/workshop/${editing!.id}`
        : "http://localhost:3000/products/workshop";

      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          sku: sku?.trim() || undefined,
          imageUrl: imageUrl?.trim() || undefined,
          priceCrc: Number(priceCrc),
          stock: Number(stock),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err?.message ?? "No se pudo guardar");
        return;
      }

      await onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xl font-bold">
              {editing ? "Editar producto" : "Nuevo producto"}
            </div>
            <div className="text-sm text-gray-600 mt-1">
              Precio en CRC, stock y opcional imagen URL
            </div>
          </div>
          <button className="border rounded-lg px-3 py-1" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <div className="mt-4 grid gap-3">
          <input
            className="border rounded-lg p-2"
            placeholder="Nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="border rounded-lg p-2"
            placeholder="SKU (opcional)"
            value={sku ?? ""}
            onChange={(e) => setSku(e.target.value)}
          />
          <input
            className="border rounded-lg p-2"
            placeholder="Image URL (opcional)"
            value={imageUrl ?? ""}
            onChange={(e) => setImageUrl(e.target.value)}
          />

          {/* ✅ NUEVO: input para subir imagen (solo si ya existe el producto) */}
          {editing && (
            <input
              type="file"
              accept="image/*"
              className="border rounded-lg p-2"
              disabled={uploading}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                await handleImageUpload(file);

                // opcional: limpiar input para permitir subir el mismo archivo otra vez
                e.currentTarget.value = "";
              }}
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <input
              className="border rounded-lg p-2"
              type="number"
              placeholder="Precio CRC"
              value={priceCrc}
              onChange={(e) => setPriceCrc(Number(e.target.value))}
            />
            <input
              className="border rounded-lg p-2"
              type="number"
              placeholder="Stock"
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
            />
          </div>

          <button
            className="mt-2 bg-black text-white py-2 rounded-lg disabled:opacity-50"
            disabled={saving || uploading}
            onClick={save}
          >
            {saving ? "Guardando..." : "Guardar"}
          </button>

          {/* ✅ NUEVO: feedback de subida */}
          {editing && uploading && (
            <div className="text-sm text-gray-600">Subiendo imagen...</div>
          )}

          {/* ✅ Nota UX */}
          {!editing && (
            <div className="text-xs text-gray-500">
              Guardá el producto primero para poder subir una imagen.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}