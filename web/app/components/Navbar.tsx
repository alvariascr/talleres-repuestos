"use client";

import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Navbar() {
  const { user, isLoggedIn, logout } = useAuth();
  const router = useRouter();
  const [search, setSearch] = useState("");

  const role = user?.role;
  const isWorkshop = role === "WORKSHOP";
  const isAdmin = role === "SUPER_ADMIN";

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!search.trim()) return;
    router.push(`/?q=${encodeURIComponent(search)}`);
  }

  return (
    <header className="border-b bg-black">
      <div className="w-full px-6 py-3 flex items-center justify-between gap-6">

        {/* ---------- IZQUIERDA: LOGO ---------- */}
        <div className="flex items-center gap-6">
          <Link
            href={isWorkshop ? "/" : "/"}
            className="text-xl font-bold whitespace-nowrap"
          >
            Repuestos CR 🚗
          </Link>
        </div>

        {/* ---------- CENTRO: BUSCADOR ---------- */}
        {!isWorkshop && (
          <form
            onSubmit={handleSearch}
            className="flex-1 max-w-2xl"
          >
            <input
              type="text"
              placeholder="Buscar repuestos..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-gray-800 text-white px-5 py-2 rounded-full outline-none focus:ring-2 focus:ring-white"
            />
          </form>
        )}

        {/* ---------- DERECHA: ACCIONES ---------- */}
        <div className="flex items-center gap-4 whitespace-nowrap">

          {/* CUSTOMER LINKS */}
          {!isWorkshop && (
            <>
              <Link href="/cart" className="hover:underline">
                Carrito
              </Link>
              <Link href="/orders" className="hover:underline">
                Mis órdenes
              </Link>
            </>
          )}

          {/* WORKSHOP LINKS */}
          {isWorkshop && (
            <>
              <Link href="/orders" className="hover:underline">
                Órdenes
              </Link>
              <Link href="/workshop/products" className="hover:underline">
                Productos
              </Link>
            </>
          )}

          {/* ADMIN */}
          {isAdmin && (
            <Link href="/dashboard/admin" className="hover:underline">
              Admin
            </Link>
          )}

          {/* LOGIN / USER */}
          {isLoggedIn && user ? (
            <>
              <span className="text-sm text-gray-300">
                {user.email}
              </span>
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="bg-white text-black px-4 py-1 rounded-full text-sm font-medium"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="bg-white text-black px-4 py-1 rounded-full text-sm font-medium"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}