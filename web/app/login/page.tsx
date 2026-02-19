"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/";
  const { login } = useAuth();

  const [email, setEmail] = useState("admin@demo.com");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("http://localhost:3000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err?.message ?? "Login falló");
        return;
      }

      const data = await res.json(); // { token, user }
      login(data.token, data.user); // ✅ guarda y actualiza navbar

      router.push(next); // ✅ vuelve a la página que quería
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="p-10 max-w-md">
      <Link href="/" className="underline text-sm">
        ← Volver
      </Link>

      <h1 className="text-3xl font-bold mt-4 mb-6">Iniciar sesión</h1>

      <form onSubmit={onSubmit} className="grid gap-3">
        <input
          className="border rounded p-2 bg-transparent"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="correo"
        />

        <input
          className="border rounded p-2 bg-transparent"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="contraseña"
        />

        <button
          className="bg-black text-white py-2 rounded disabled:opacity-50"
          disabled={loading}
        >
          {loading ? "Entrando..." : "Entrar"}
        </button>

        {/* ✅ opcional: mensaje de por qué está aquí */}
        {next !== "/" && (
          <p className="text-sm text-gray-600 mt-2">
            Inicia sesión para continuar con tu compra.
          </p>
        )}
      </form>
    </main>
  );
}
