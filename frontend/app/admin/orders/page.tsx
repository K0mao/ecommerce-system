"use client";

import React, { useEffect, useState } from "react";
import useAuth from "@/hooks/useAuth/useAuth";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS } from "@/lib/api";
import {
  ClipboardList,
  Search,
  Eye,
  X,
  Loader2,
  Package,
  MapPin,
  User,
  Calendar,
  Hash,
} from "lucide-react";
import styles from "./AdminOrders.module.css";

type OrderItem = {
  productId: { name: string; image?: string; _id: string; price?: number };
  quantity: number;
  price: number;
};

type Order = {
  _id: string;
  userId: { username: string; email: string; firstName?: string; lastName?: string };
  items: OrderItem[];
  total: number;
  status: string;
  name: string;
  phone: string;
  address: string;
  createdAt: string;
  updatedAt: string;
};

const ORDER_STATUSES = ["pending", "shipped", "completed", "cancelled"] as const;

const AdminOrdersPage = () => {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [statusLoading, setStatusLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) router.push("/shop");
  }, [user, authLoading, router]);
  useEffect(() => {
    if (user?.role === "admin") fetchOrders();
  }, [user]);

  const fetchOrders = async () => {
    try {
      const res = await fetch(API_ENDPOINTS.ADMIN_ORDERS, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || data.data || data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    setStatusLoading(orderId);
    try {
      const res = await fetch(
        API_ENDPOINTS.ADMIN_ORDER_UPDATE_STATUS(orderId),
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        }
      );
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to update status");
      }
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId ? { ...o, status: newStatus } : o
        )
      );
      if (detailOrder?._id === orderId) {
        setDetailOrder((prev) =>
          prev ? { ...prev, status: newStatus } : null
        );
      }
    } catch (err: any) {
      alert(err.message || "ไม่สามารถเปลี่ยนสถานะได้");
    } finally {
      setStatusLoading(null);
    }
  };

  const filtered = orders.filter((o) => {
    const matchSearch =
      o._id.toLowerCase().includes(search.toLowerCase()) ||
      o.userId?.username?.toLowerCase().includes(search.toLowerCase()) ||
      o.userId?.email?.toLowerCase().includes(search.toLowerCase()) ||
      o.name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      filterStatus === "all" || o.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const getStatusClass = (status: string) => {
    const map: Record<string, string> = {
      completed: styles.statusCompleted,
      pending: styles.statusPending,
      cancelled: styles.statusCancelled,
      shipped: styles.statusShipped,
    };
    return map[status] || styles.statusBadge;
  };

  const getStatusLabel = (status: string) => {
    const map: Record<string, string> = {
      pending: "รอดำเนินการ",
      shipped: "กำลังจัดส่ง",
      completed: "สำเร็จ",
      cancelled: "ยกเลิก",
    };
    return map[status] || status;
  };

  if (authLoading || loading) {
    return (
      <div className={styles.loadingWrapper}>
        <div className={styles.spinner} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.headerTitle}>
            <ClipboardList style={{ width: 32, height: 32 }} /> Admin Orders
          </h1>
          <p className={styles.headerSubtitle}>
            Track and manage customer orders ({orders.length} total)
          </p>
        </div>
      </div>

      <div className={styles.content}>
        {/* Toolbar */}
        <div className={styles.toolbar}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <div className={styles.searchWrapper}>
              <Search className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search by ID, username, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className={styles.searchInput}
              style={{ width: "auto", paddingLeft: 16 }}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="shipped">Shipped</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div style={{ fontSize: 14, color: "#94a3b8" }}>
            {filtered.length} order{filtered.length !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Table */}
        <div className={styles.tableWrapper}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead className={styles.tableHead}>
                <tr>
                  <th className={styles.th}>Order ID</th>
                  <th className={styles.th}>Customer</th>
                  <th className={styles.th}>Items</th>
                  <th className={styles.th}>Total</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.th}>Date</th>
                  <th className={styles.thRight}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr className={styles.emptyRow}>
                    <td colSpan={7} className={styles.td}>
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((order) => (
                    <tr key={order._id} className={styles.tableRow}>
                      <td className={styles.td}>
                        <span style={{ fontFamily: "monospace", fontSize: 13, color: "#64748b", background: "#f8fafc", padding: "2px 8px", borderRadius: 8 }}>
                          #{order._id.slice(-8)}
                        </span>
                      </td>
                      <td className={styles.td}>
                        <div>
                          <p style={{ fontWeight: 600, color: "#1e293b", margin: 0 }}>{order.userId?.username || order.name || "Unknown"}</p>
                          <p style={{ fontSize: 12, color: "#94a3b8", margin: 0 }}>{order.userId?.email || "-"}</p>
                        </div>
                      </td>
                      <td className={styles.td}>
                        <span style={{ fontSize: 14, color: "#64748b" }}>{order.items?.length || 0} items</span>
                      </td>
                      <td className={styles.td}>
                        <span style={{ fontWeight: 600, color: "#1e293b" }}>฿{(order.total || 0).toLocaleString()}</span>
                      </td>
                      <td className={styles.td}>
                        <select
                          value={order.status || "pending"}
                          onChange={(e) =>
                            handleStatusChange(order._id, e.target.value)
                          }
                          disabled={statusLoading === order._id}
                          className={`${styles.statusSelect} ${getStatusClass(order.status)}`}
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {getStatusLabel(s)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={styles.td}>
                        <span style={{ fontSize: 14, color: "#94a3b8" }}>
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleDateString(
                                "th-TH",
                                {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                }
                              )
                            : "-"}
                        </span>
                      </td>
                      <td className={styles.tdRight}>
                        <button
                          onClick={() => setDetailOrder(order)}
                          className={styles.viewBtn}
                          title="View Details"
                        >
                          <Eye style={{ width: 16, height: 16 }} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ===== Order Detail Modal ===== */}
      {detailOrder && (
        <div
          className={styles.modalOverlay}
          onClick={() => setDetailOrder(null)}
        >
          <div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Order Details</h2>
              <button
                onClick={() => setDetailOrder(null)}
                className={styles.modalCloseBtn}
              >
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <div className={styles.modalBody}>
              {/* Order info */}
              <div className={styles.detailSection}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 12, background: "#f8fafc", borderRadius: 12 }}>
                    <Hash style={{ width: 14, height: 14, color: "#94a3b8", marginTop: 2 }} />
                    <div>
                      <p className={styles.detailLabel}>Order ID</p>
                      <p className={styles.detailValue}>#{detailOrder._id.slice(-8)}</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 12, background: "#f8fafc", borderRadius: 12 }}>
                    <Calendar style={{ width: 14, height: 14, color: "#94a3b8", marginTop: 2 }} />
                    <div>
                      <p className={styles.detailLabel}>Date</p>
                      <p className={styles.detailValue}>
                        {detailOrder.createdAt
                          ? new Date(detailOrder.createdAt).toLocaleDateString(
                              "th-TH",
                              {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )
                          : "-"}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 12, background: "#f8fafc", borderRadius: 12 }}>
                    <User style={{ width: 14, height: 14, color: "#94a3b8", marginTop: 2 }} />
                    <div>
                      <p className={styles.detailLabel}>Customer</p>
                      <p className={styles.detailValue}>{detailOrder.userId?.username || detailOrder.name || "Unknown"}</p>
                      <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>{detailOrder.userId?.email || "-"}</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 12, background: "#f8fafc", borderRadius: 12 }}>
                    <MapPin style={{ width: 14, height: 14, color: "#94a3b8", marginTop: 2 }} />
                    <div>
                      <p className={styles.detailLabel}>Address</p>
                      <p className={styles.detailValue}>{detailOrder.address || "-"}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status */}
              <div className={styles.detailSection}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 16, background: "#f8fafc", borderRadius: 12 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: "#475569" }}>Status:</span>
                  <select
                    value={detailOrder.status || "pending"}
                    onChange={(e) =>
                      handleStatusChange(detailOrder._id, e.target.value)
                    }
                    disabled={statusLoading === detailOrder._id}
                    className={styles.statusSelect}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {getStatusLabel(s)}
                      </option>
                    ))}
                  </select>
                  {statusLoading === detailOrder._id && (
                    <Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite", color: "#6366f1" }} />
                  )}
                </div>
              </div>

              {/* Items */}
              <div className={styles.detailSection}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1e293b", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                  <Package style={{ width: 16, height: 16 }} />{" "}
                  Order Items ({detailOrder.items?.length || 0})
                </h3>
                <div className={styles.detailItems}>
                  {detailOrder.items?.map((item, idx) => (
                    <div key={idx} className={styles.detailItem}>
                      <img
                        src={item.productId?.image || "https://picsum.photos/48/48"}
                        className={styles.detailItemImage}
                      />
                      <div style={{ flex: 1 }}>
                        <p className={styles.detailItemName}>{item.productId?.name || "Unknown Product"}</p>
                        <p className={styles.detailItemMeta}>฿{item.price.toLocaleString()} × {item.quantity}</p>
                      </div>
                      <p className={styles.detailItemTotal}>฿{(item.price * item.quantity).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div className={styles.detailTotalRow}>
                <span className={styles.detailTotalLabel}>Total</span>
                <span className={styles.detailTotalValue}>฿{(detailOrder.total || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
