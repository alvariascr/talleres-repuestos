"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function OrderSuccessPage() {
  const sp = useSearchParams();
  const number = sp.get("number");

  return (
    <main className="p-10">
      <h1 className="text-3xl font-bold">✅ Orden creada</h1>

      <p className="mt-4 text-lg">
        {number ? (
          <>
            Tu número de orden es: <b>{number}</b>
          </>
        ) : (
          "Tu orden fue creada."
        )}
      </p>

      <p className="mt-2 text-gray-600">
        Retiro en local. El pago se realiza en el establecimiento.
      </p>

      <Link className="inline-block mt-6 underline" href="/">
        Volver a tiendas
      </Link>
    </main>
  );
}
