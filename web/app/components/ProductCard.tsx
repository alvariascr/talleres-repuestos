"use client";

import Image from "next/image";

type Props = {
    name: string;
    priceCrc: number;
    stock: number;
    imageUrl?: string;
    actionLabel: string;
    disabled?: boolean;
    onAction: () => void;
};

export default function ProductCard({
    name,
    priceCrc,
    stock,
    imageUrl,
    actionLabel,
    disabled,
    onAction,
}: Props) {
    return (
        <div className="group border rounded-2xl overflow-hidden hover:bg-white/5 transition">
            <div className="relative w-full h-40 bg-white/5">
                <Image
                    src={imageUrl || "https://via.placeholder.com/600x400?text=Producto"}
                    alt={name}
                    fill
                    className="object-cover group-hover:scale-[1.02] transition"
                    sizes="(max-width: 768px) 100vw, 33vw"
                />
                <div className="absolute top-3 left-3 text-xs px-2 py-1 rounded-full bg-black/60 border border-white/10">
                    Stock: {stock}
                </div>
            </div>

            <div className="p-4">
                <div className="font-semibold leading-tight">{name}</div>
                <div className="text-sm text-gray-400 mt-1">
                    ₡ {priceCrc.toLocaleString("es-CR")}
                </div>

                <button
                    className="mt-3 w-full rounded-xl py-2 bg-white text-black font-semibold hover:opacity-90 disabled:opacity-40"
                    disabled={disabled}
                    onClick={onAction}
                >
                    {actionLabel}
                </button>
            </div>
        </div>
    );
}