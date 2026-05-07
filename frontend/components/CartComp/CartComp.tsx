"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft, CreditCard } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { API_ENDPOINTS, fetchWithAuth } from "@/lib/api";
import styles from "./Cart.module.css";

const CartComp = () => {
  const { cartItems, totalPrice, fetchCart } = useCart();
  const router = useRouter();

  const increaseQuantity = async (productId: string) => {
    try {
      const item = cartItems.find((i) => i.product._id === productId);
      if (!item || item.quantity >= item.product.stock) return;
      const res = await fetchWithAuth(API_ENDPOINTS.CART_UPDATE, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: item.quantity + 1 }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message); }
      await fetchCart();
    } catch (err: any) { alert(err.message); }
  };

  const decreaseQuantity = async (productId: string) => {
    try {
      const item = cartItems.find((i) => i.product._id === productId);
      if (!item) return;
      if (item.quantity <= 1) {
        await fetchWithAuth(API_ENDPOINTS.CART_REMOVE, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) });
        await fetchCart();
        return;
      }
      const res = await fetchWithAuth(API_ENDPOINTS.CART_UPDATE, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, quantity: item.quantity - 1 }) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message); }
      await fetchCart();
    } catch (err: any) { alert(err.message); }
  };

  useEffect(() => { fetchCart(); }, [fetchCart]);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <a href="/shop" className={styles.backBtn}>
              <ArrowLeft style={{ width: 20, height: 20 }} />
            </a>
            <div>
              <h1 className={styles.title}>ตะกร้าสินค้า</h1>
              <p className={styles.subtitle}>
                {cartItems.length > 0
                  ? `${cartItems.length} สินค้าในตะกร้า`
                  : "ตะกร้าว่าง"}
              </p>
            </div>
          </div>
        </div>

        {cartItems.length === 0 ? (
          <div className={styles.emptyBox}>
            <ShoppingBag style={{ width: 64, height: 64, color: "#cbd5e1" }} />
            <h2 className={styles.emptyTitle}>ตะกร้าว่าง</h2>
            <p className={styles.emptyDesc}>ดูเหมือนคุณยังไม่ได้เพิ่มสินค้าลงตะกร้า</p>
            <a href="/shop" className={styles.shopBtn}>
              <ArrowLeft style={{ width: 16, height: 16 }} /> กลับไปช้อปปิ้ง
            </a>
          </div>
        ) : (
          <>
            {/* Cart items list */}
            <div className={styles.cartList}>
              {cartItems.map((item) => (
                <div key={item.product._id} className={styles.cartItem}>
                  <img
                    src={item.product.image || "https://picsum.photos/100/100"}
                    className={styles.itemImage}
                    alt={item.product.name}
                  />
                  <div className={styles.itemInfo}>
                    <div className={styles.itemName}>{item.product.name}</div>
                    <div className={styles.itemPrice}>
                      ฿{item.product.price.toLocaleString()}
                    </div>
                  </div>
                  <div className={styles.itemActions}>
                    <div className={styles.quantityControl}>
                      <button
                        onClick={() => decreaseQuantity(item.product._id)}
                        className={styles.qtyBtn}
                      >
                        {item.quantity === 1 ? (
                          <Trash2 style={{ width: 14, height: 14 }} />
                        ) : (
                          <Minus style={{ width: 14, height: 14 }} />
                        )}
                      </button>
                      <span className={styles.qtyValue}>{item.quantity}</span>
                      <button
                        onClick={() => increaseQuantity(item.product._id)}
                        disabled={item.quantity >= item.product.stock}
                        className={styles.qtyBtn}
                      >
                        <Plus style={{ width: 14, height: 14 }} />
                      </button>
                    </div>
                    <div className={styles.itemTotal}>
                      ฿{(item.product.price * item.quantity).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order summary */}
            <div className={styles.summaryCard}>
              <h3 className={styles.summaryTitle}>สรุปคำสั่งซื้อ</h3>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>
                  สินค้า ({cartItems.length} รายการ)
                </span>
                <span className={styles.summaryValue}>
                  ฿{totalPrice.toLocaleString()}
                </span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>ค่าจัดส่ง</span>
                <span className={styles.summaryShipping}>ฟรี</span>
              </div>
              <div className={styles.summaryDivider} />
              <div className={styles.summaryTotalRow}>
                <span className={styles.summaryTotalLabel}>ยอดรวมทั้งสิ้น</span>
                <span className={styles.summaryTotalValue}>
                  ฿{totalPrice.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                className={styles.checkoutBtn}
                onClick={() => router.push("/checkout")}
              >
                <CreditCard style={{ width: 20, height: 20 }} /> ดำเนินการชำระเงิน
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CartComp;
