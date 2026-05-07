"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { API_ENDPOINTS, fetchWithAuth } from "@/lib/api";

export type Product = {
  _id: string;
  name: string;
  price: number;
  description: string;
  stock: number;
  image: string;
};

export type CartItem = {
  product: Product;
  quantity: number;
};

type CartContextType = {
  cartItems: CartItem[];
  cartCount: number;
  totalPrice: number;
  setCartItems: React.Dispatch<React.SetStateAction<CartItem[]>>;
  fetchCart: () => Promise<void>;
  addToCartLocal: (product: Product, quantity: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const totalPrice = cartItems.reduce(
    (total, item) => total + (item.product?.price ?? 0) * item.quantity,
    0
  );

  const fetchCart = useCallback(async () => {
    try {
      const res = await fetchWithAuth(API_ENDPOINTS.CART);
      if (!res.ok) {
        // ยังไม่ล็อกอินหรือตะกร้าว่าง — ละเว้นเงียบๆ
        return;
      }
      const data = await res.json();
      const mapped = (data.items || [])
        .filter((i: any) => i.productId != null)
        .map((i: any) => ({
          product: i.productId,
          quantity: i.quantity,
        }));
      setCartItems(mapped);
    } catch (err) {
      console.error("Failed to fetch cart:", err);
    }
  }, []);

  const addToCartLocal = useCallback(
    (product: Product, quantity: number) => {
      setCartItems((prev) => {
        const exist = prev.find((item) => item.product._id === product._id);
        if (exist) {
          return prev.map((item) =>
            item.product._id === product._id
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }
        return [...prev, { product, quantity }];
      });
    },
    []
  );

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  // ดึงข้อมูลตะกร้าจากเซิร์ฟเวอร์เมื่อโหลดครั้งแรก (ถ้าผู้ใช้ล็อกอินอยู่)
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        totalPrice,
        setCartItems,
        fetchCart,
        addToCartLocal,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
