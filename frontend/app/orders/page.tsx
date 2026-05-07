"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Package,
  ChevronDown,
  ChevronUp,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  ShoppingBag,
  ArrowLeft,
  Loader2,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import useAuth from "@/hooks/useAuth/useAuth";
import { API_ENDPOINTS } from "@/lib/api";
import styles from "./Orders.module.css";

type OrderItem = {
  productId: {
    _id: string;
    name: string;
    price: number;
    image?: string;
  };
  quantity: number;
  price: number;
};

type Order = {
  _id: string;
  items: OrderItem[];
  total: number;
  name: string;
  phone: string;
  address: string;
  status: "pending" | "paid" | "shipped" | "completed" | "cancelled";
  createdAt: string;
  updatedAt: string;
};

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bg: string; icon: React.ReactNode }
> = {
  pending: {
    label: "รอชำระเงิน",
    color: "#f59e0b",
    bg: "#fef3c7",
    icon: <Clock style={{ width: 14, height: 14 }} />,
  },
  paid: {
    label: "ชำระเงินแล้ว",
    color: "#3b82f6",
    bg: "#dbeafe",
    icon: <CheckCircle2 style={{ width: 14, height: 14 }} />,
  },
  shipped: {
    label: "กำลังจัดส่ง",
    color: "#8b5cf6",
    bg: "#ede9fe",
    icon: <Truck style={{ width: 14, height: 14 }} />,
  },
  completed: {
    label: "สำเร็จ",
    color: "#10b981",
    bg: "#d1fae5",
    icon: <CheckCircle2 style={{ width: 14, height: 14 }} />,
  },
  cancelled: {
    label: "ยกเลิก",
    color: "#ef4444",
    bg: "#fee2e2",
    icon: <XCircle style={{ width: 14, height: 14 }} />,
  },
};

const OrdersPage = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch(API_ENDPOINTS.MY_ORDERS, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch orders");
      const data = await res.json();
      const sorted = Array.isArray(data)
        ? data.sort(
            (a: Order, b: Order) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        : [];
      setOrders(sorted);
    } catch {
      setError("ไม่สามารถโหลดประวัติการสั่งซื้อได้");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated, authLoading, fetchOrders]);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("th-TH", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (authLoading) {
    return (
      <div className={styles.pageWrapper}>
        <div className={styles.loadingContainer}>
          <Loader2 className={styles.spinner} />
          <p>กำลังตรวจสอบสถานะ...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className={styles.pageWrapper}>
        <div className={styles.container}>
          <div className={styles.notAuthBox}>
            <ShoppingBag style={{ width: 64, height: 64, color: "#94a3b8" }} />
            <h2 className={styles.notAuthTitle}>กรุณาเข้าสู่ระบบ</h2>
            <p className={styles.notAuthDesc}>เข้าสู่ระบบเพื่อดูประวัติการสั่งซื้อของคุณ</p>
            <Link href="/login" className={styles.loginBtn}>เข้าสู่ระบบ</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <Link href="/shop" className={styles.backBtn}>
              <ArrowLeft style={{ width: 20, height: 20 }} />
            </Link>
            <div>
              <h1 className={styles.title}>ประวัติการสั่งซื้อ</h1>
              <p className={styles.subtitle}>
                {orders.length > 0 ? `ทั้งหมด ${orders.length} รายการ` : "ยังไม่มีรายการสั่งซื้อ"}
              </p>
            </div>
          </div>
          <Package style={{ width: 32, height: 32, color: "#6366f1" }} />
        </div>

        {/* Loading */}
        {loading && (
          <div className={styles.loadingContainer}>
            <Loader2 className={styles.spinner} />
            <p>กำลังโหลดประวัติการสั่งซื้อ...</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className={styles.errorBox}>
            <XCircle style={{ width: 20, height: 20, color: "#ef4444" }} />
            <p style={{ margin: 0 }}>{error}</p>
            <button onClick={fetchOrders} className={styles.retryBtn}>ลองใหม่</button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && orders.length === 0 && (
          <div className={styles.emptyBox}>
            <Package style={{ width: 80, height: 80, color: "#cbd5e1" }} />
            <h3 className={styles.emptyTitle}>ยังไม่มีประวัติการสั่งซื้อ</h3>
            <p className={styles.emptyDesc}>เริ่มช้อปปิ้งเลย! สินค้าที่คุณสั่งซื้อจะแสดงที่นี่</p>
            <Link href="/shop" className={styles.shopBtn}>
              <ShoppingBag style={{ width: 16, height: 16 }} />
              ไปช้อปเลย
            </Link>
          </div>
        )}

        {/* Order list */}
        {!loading && !error && orders.length > 0 && (
          <div className={styles.orderList}>
            {orders.map((order) => {
              const statusCfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
              const isExpanded = expandedId === order._id;

              return (
                <div key={order._id} className={styles.orderCard}>
                  {/* Order header */}
                  <div className={styles.orderHeader} onClick={() => toggleExpand(order._id)}>
                    <div className={styles.orderHeaderLeft}>
                      <div className={styles.orderIdRow}>
                        <span className={styles.orderIdLabel}>หมายเลขคำสั่งซื้อ</span>
                        <span className={styles.orderId}>#{order._id.slice(-8).toUpperCase()}</span>
                      </div>
                      <div className={styles.orderDate}>{formatDate(order.createdAt)}</div>
                    </div>
                    <div className={styles.orderHeaderRight}>
                      <span
                        className={styles.statusBadge}
                        style={{ color: statusCfg.color, backgroundColor: statusCfg.bg }}
                      >
                        {statusCfg.icon}
                        {statusCfg.label}
                      </span>
                      <span className={styles.orderTotal}>฿{order.total.toLocaleString()}</span>
                      {isExpanded ? (
                        <ChevronUp style={{ width: 18, height: 18, color: "#94a3b8" }} />
                      ) : (
                        <ChevronDown style={{ width: 18, height: 18, color: "#94a3b8" }} />
                      )}
                    </div>
                  </div>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className={styles.orderDetails}>
                      {/* Shipping info */}
                      <div className={styles.shippingInfo}>
                        <h4 className={styles.sectionLabel}>ข้อมูลการจัดส่ง</h4>
                        <div className={styles.infoGrid}>
                          <div className={styles.infoItem}>
                            <User style={{ width: 14, height: 14, color: "#6366f1" }} />
                            <span>{order.name}</span>
                          </div>
                          <div className={styles.infoItem}>
                            <Phone style={{ width: 14, height: 14, color: "#6366f1" }} />
                            <span>{order.phone}</span>
                          </div>
                          <div className={styles.infoItem}>
                            <MapPin style={{ width: 14, height: 14, color: "#6366f1" }} />
                            <span>{order.address}</span>
                          </div>
                        </div>
                      </div>

                      {/* Items */}
                      <div className={styles.itemsSection}>
                        <h4 className={styles.sectionLabel}>รายการสินค้า ({order.items.length} รายการ)</h4>
                        <div className={styles.itemsList}>
                          {order.items.map((item, idx) => (
                            <div key={idx} className={styles.itemRow}>
                              <div className={styles.itemImage}>
                                {item.productId?.image ? (
                                  <img src={item.productId.image} alt={item.productId?.name || "Product"} />
                                ) : (
                                  <div className={styles.itemImagePlaceholder}>
                                    <Package style={{ width: 20, height: 20, color: "#94a3b8" }} />
                                  </div>
                                )}
                              </div>
                              <div className={styles.itemInfo}>
                                <span className={styles.itemName}>{item.productId?.name || "สินค้า"}</span>
                                <span className={styles.itemMeta}>฿{item.price.toLocaleString()} × {item.quantity}</span>
                              </div>
                              <div className={styles.itemTotal}>฿{(item.price * item.quantity).toLocaleString()}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Total */}
                      <div className={styles.totalRow}>
                        <span className={styles.totalLabel}>ยอดรวมทั้งสิ้น</span>
                        <span className={styles.totalAmount}>฿{order.total.toLocaleString()}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
