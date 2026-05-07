"use client";

import { useState, useEffect, useCallback } from "react";
import { API_BASE_URL } from "@/lib/api";

export type User = {
  _id: string;
  publicId: string;
  username: string;
  email: string;
  role: "user" | "admin";
  firstName?: string;
  lastName?: string;
  tel?: string;
};

type UseAuthReturn = {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
};

const useAuth = (): UseAuthReturn => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      // Backend ใช้ httpOnly cookies — ไม่ต้องใช้ localStorage
      // เพียงส่ง credentials: "include" แล้ว cookies จะถูกส่งอัตโนมัติ
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        credentials: "include",
      });
      if (!res.ok) {
        setUser(null);
      } else {
        const data = await res.json();
        setUser(data.user || data);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Login failed");
    }
    // Backend ตั้งค่า httpOnly cookies อัตโนมัติผ่าน setCookies()
    // ไม่ต้องเก็บ token ใน localStorage
    await fetchUser();
  }, [fetchUser]);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // ละเว้นข้อผิดพลาด — ล้างสถานะ local ไม่ว่าจะเกิดอะไรขึ้น
    }
    setUser(null);
  }, []);

  return {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
  };
};

export default useAuth;
