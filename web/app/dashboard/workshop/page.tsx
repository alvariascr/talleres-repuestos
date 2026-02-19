import Link from "next/link";

export default function WorkshopDashboard() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Panel Taller</h1>
      <p className="text-gray-600">Aquí verás pedidos del taller, estados y ventas.</p>

      <div className="flex gap-3">
        <Link className="border rounded px-4 py-2" href="/orders">
          Órdenes del taller (por storeId)
        </Link>
      </div>
    </div>
  );
}
