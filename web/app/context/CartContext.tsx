"use client";

import React, { createContext, useContext, useMemo, useState, useEffect } from "react";

export type CartItem = {
  id: string;
  name: string;
  priceCrc: number;
  qty: number;
  storeId: string;
};

type CartContextType = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "qty">) => void;
  removeItem: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  totalCrc: number;
  count: number;
};

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  // 1) Cargar carrito desde localStorage (al iniciar)
  useEffect(() => {
    try {
      const raw = localStorage.getItem("tr_cart_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch (e) {
      // si hay datos corruptos, no rompemos la app
      console.warn("Carrito localStorage inválido, se ignora.");
    }
  }, []);

  // 2) Guardar carrito en localStorage (cada vez que cambie)
  useEffect(() => {
    try {
      localStorage.setItem("tr_cart_v1", JSON.stringify(items));
    } catch (e) {
      console.warn("No se pudo guardar carrito en localStorage.");
    }
  }, [items]);

  const addItem = (item: Omit<CartItem, "qty">) => {
    setItems((prev) => {
      const existing = prev.find((p) => p.id === item.id);
      if (existing) {
        return prev.map((p) => (p.id === item.id ? { ...p, qty: p.qty + 1 } : p));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const removeItem = (id: string) => setItems((prev) => prev.filter((p) => p.id !== id));

  const setQty = (id: string, qty: number) =>
    setItems((prev) =>
      prev
        .map((p) => (p.id === id ? { ...p, qty } : p))
        .filter((p) => p.qty > 0),
    );

  const clear = () => setItems([]);

  const totalCrc = useMemo(
    () => items.reduce((acc, it) => acc + it.priceCrc * it.qty, 0),
    [items],
  );

  const count = useMemo(() => items.reduce((acc, it) => acc + it.qty, 0), [items]);

  const value: CartContextType = {
    items,
    addItem,
    removeItem,
    setQty,
    clear,
    totalCrc,
    count,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}


export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}
