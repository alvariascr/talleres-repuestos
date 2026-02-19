"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";

type Order = {
    id: string;
    number: string;
    status: string;
    totalCrc: number;
    createdAt: string;
    user?: { email: string };
};

export default function WorkshopOrdersPage() {
    const { token } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);

    async function load() {
        const res = await fetch("http://localhost:3000/orders", {
            headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        setOrders(Array.isArray(data) ? data : []);
    }

    async function changeStatus(id: string, status: string) {
        await fetch(`http://localhost:3000/orders/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ status }),
        });

        load();
    }

    useEffect(() => {
        if (token) load();
    }, [token]);

    return (
        <main className="p-10">
            <h1 className="text-3xl font-bold mb-6">Órdenes de mi tienda</h1>

            <div className="grid gap-4">
                {orders.map((o) => (
                    <div key={o.id} className="border rounded-xl p-5 shadow-sm">
                        <div className="flex justify-between">
                            <div>
                                <div className="font-bold text-lg">{o.number}</div>
                                <div className="text-sm text-gray-500">
                                    {new Date(o.createdAt).toLocaleString("es-CR")}
                                </div>
                                <div className="text-sm text-gray-500">
                                    Cliente: {o.user?.email}
                                </div>
                            </div>

                            <div className="text-right">
                                <div className="font-bold">
                                    ₡ {o.totalCrc.toLocaleString("es-CR")}
                                </div>

                                <select
                                    value={o.status}
                                    onChange={(e) => changeStatus(o.id, e.target.value)}
                                    className="mt-2 border rounded px-2 py-1"
                                >
                                    <option value="PENDING">PENDING</option>
                                    <option value="PAID">PAID</option>
                                    <option value="READY">READY</option>
                                    <option value="PICKED_UP">PICKED_UP</option>
                                    <option value="CANCELLED">CANCELLED</option>
                                </select>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </main>
    );
}
