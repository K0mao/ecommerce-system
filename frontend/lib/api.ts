// การตั้งค่า API แบบรวมศูนย์
// URL ของเซิร์ฟเวอร์ Backend - เปลี่ยนหาก backend รันที่พอร์ตอื่น
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// fetch พร้อม auto-refresh token เมื่อได้ 401
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

export async function fetchWithAuth(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(input, { ...init, credentials: "include" });

  if (res.status === 401 && !isRefreshing) {
    isRefreshing = true;
    refreshPromise = (async () => {
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (refreshRes.ok) {
          return true; // refresh สำเร็จ
        }
        return false; // refresh ล้มเหลว
      } catch {
        return false;
      } finally {
        isRefreshing = false;
        refreshPromise = null;
      }
    })();
  }

  // ถ้ากำลัง refresh อยู่ รอให้เสร็จก่อน
  if (res.status === 401 && refreshPromise) {
    const refreshed = await refreshPromise;
    if (refreshed) {
      // retry คำขอเดิม
      return fetch(input, { ...init, credentials: "include" });
    }
  }

  return res;
}

export const API_ENDPOINTS = {
  // ยืนยันตัวตน
  LOGIN: `${API_BASE_URL}/auth/login`,
  REGISTER: `${API_BASE_URL}/auth/register`,
  LOGOUT: `${API_BASE_URL}/auth/logout`,
  ME: `${API_BASE_URL}/auth/me`,

  // สินค้า
  PRODUCTS: (page: number, limit: number, sort?: string, name?: string) =>
    `${API_BASE_URL}/products?page=${page}&limit=${limit}${sort ? `&sort=${sort}` : ""}${name ? `&name=${encodeURIComponent(name)}` : ""}`,
  PRODUCT_BY_ID: (id: string) => `${API_BASE_URL}/products/${id}`,

  // ตะกร้าสินค้า
  CART: `${API_BASE_URL}/cart`,
  CART_ADD: `${API_BASE_URL}/cart`,
  CART_UPDATE: `${API_BASE_URL}/cart/update`,
  CART_REMOVE: `${API_BASE_URL}/cart/remove`,
  CART_CLEAR: `${API_BASE_URL}/cart/clear`,

  // ออเดอร์
  CHECKOUT: `${API_BASE_URL}/orders/checkout`,
  MY_ORDERS: `${API_BASE_URL}/orders/my`,
  ORDER_BY_ID: (id: string) => `${API_BASE_URL}/orders/${id}`,

  // ชำระเงิน (Omise)
  OMISE_PUBLIC_KEY: `${API_BASE_URL}/payment/omise-key`,
  PAYMENT_CHARGE: `${API_BASE_URL}/payment/charge`,
  PAYMENT_MOCK_CHARGE: `${API_BASE_URL}/payment/mock-charge`,

  // แอดมิน (backend ใช้ route เดียวกันกับ AdminGuard ไม่มี /admin prefix)
  ADMIN_PRODUCTS: (page: number, limit: number) =>
    `${API_BASE_URL}/products?page=${page}&limit=${limit}`,
  ADMIN_PRODUCT_CREATE: `${API_BASE_URL}/products`,
  ADMIN_PRODUCT_UPDATE: (id: string) => `${API_BASE_URL}/products/${id}`,
  ADMIN_PRODUCT_DELETE: (id: string) => `${API_BASE_URL}/products/${id}`,
  ADMIN_ORDERS: `${API_BASE_URL}/orders`,
  ADMIN_ORDER_UPDATE_STATUS: (orderId: string) =>
    `${API_BASE_URL}/orders/${orderId}/status`,
  ADMIN_RECENT_ORDERS: `${API_BASE_URL}/orders/recent`,
} as const;
