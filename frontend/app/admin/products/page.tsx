"use client";

import React, { useEffect, useState } from "react";
import useAuth from "@/hooks/useAuth/useAuth";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS } from "@/lib/api";
import { Package, Plus, Pencil, Trash2, Search, X, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./AdminProducts.module.css";

type Product = {
  _id: string;
  name: string;
  price: number;
  description: string;
  stock: number;
  image: string;
};

type ProductFormData = {
  name: string;
  price: string;
  description: string;
  stock: string;
  image: string;
};

const emptyForm: ProductFormData = {
  name: "",
  price: "",
  description: "",
  stock: "",
  image: "",
};

const ITEMS_PER_PAGE = 10;

const getStockClass = (stock: number) => {
  if (stock === 0) return styles.stockZero;
  if (stock <= 5) return styles.stockLow;
  return styles.stockOk;
};

const AdminProductsPage = () => {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormData>(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) router.push("/shop");
  }, [user, authLoading, router]);
  useEffect(() => {
    if (user?.role === "admin") fetchProducts();
  }, [user, page]);

  const fetchProducts = async () => {
    try {
      const res = await fetch(API_ENDPOINTS.ADMIN_PRODUCTS(page, ITEMS_PER_PAGE), {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || data.data || data);
        setTotalPages(data.totalPages || 1);
        setTotalProducts(data.total || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push("...");
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (page < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      price: String(product.price),
      description: product.description || "",
      stock: String(product.stock || 0),
      image: product.image || "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim() || !form.price.trim()) {
      setFormError("ชื่อสินค้าและราคาเป็นข้อมูลจำเป็น");
      return;
    }

    const price = Number(form.price);
    const stock = Number(form.stock) || 0;
    if (isNaN(price) || price < 0) {
      setFormError("ราคาต้องเป็นตัวเลขที่มากกว่า 0");
      return;
    }

    setFormLoading(true);
    try {
      const body = {
        name: form.name.trim(),
        price,
        description: form.description.trim(),
        stock,
        image: form.image.trim(),
      };

      const url = editingProduct
        ? API_ENDPOINTS.ADMIN_PRODUCT_UPDATE(editingProduct._id)
        : API_ENDPOINTS.ADMIN_PRODUCT_CREATE;
      const method = editingProduct ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Operation failed");
      }

      setModalOpen(false);
      await fetchProducts();
    } catch (err: any) {
      setFormError(err.message || "เกิดข้อผิดพลาด");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (productId: string) => {
    setFormLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.ADMIN_PRODUCT_DELETE(productId), {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Delete failed");
      }
      setDeleteConfirm(null);
      await fetchProducts();
    } catch (err: any) {
      alert(err.message || "ไม่สามารถลบสินค้าได้");
    } finally {
      setFormLoading(false);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
  );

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
            <Package style={{ width: 32, height: 32 }} /> Admin Products
          </h1>
          <p className={styles.headerSubtitle}>
            Manage your product inventory ({totalProducts} products)
          </p>
        </div>
      </div>

      <div className={styles.content}>
        {/* Toolbar */}
        <div className={styles.toolbar}>
          <div className={styles.searchWrapper}>
            <Search className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={styles.searchInput}
            />
          </div>
          <button onClick={openAddModal} className={styles.addProductBtn}>
            <Plus style={{ width: 16, height: 16 }} /> Add Product
          </button>
        </div>

        {/* Table */}
        <div className={styles.tableWrapper}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead className={styles.tableHead}>
                <tr>
                  <th className={styles.th}>Product</th>
                  <th className={styles.th}>Price</th>
                  <th className={styles.th}>Stock</th>
                  <th className={styles.thRight}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr className={styles.emptyRow}>
                    <td colSpan={4} className={styles.td}>
                      No products found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((product) => (
                    <tr key={product._id} className={styles.tableRow}>
                      <td className={styles.td}>
                        <div className={styles.productCell}>
                          <img
                            src={product.image || "https://picsum.photos/50/50"}
                            className={styles.productImage}
                          />
                          <div>
                            <p className={styles.productName}>{product.name}</p>
                            <p className={styles.productDescription}>{product.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className={styles.td}>
                        <span className={styles.productPrice}>
                          ฿{product.price.toLocaleString()}
                        </span>
                      </td>
                      <td className={styles.td}>
                        <span className={`${styles.stockBadge} ${getStockClass(product.stock)}`}>
                          {product.stock}
                        </span>
                      </td>
                      <td className={styles.tdRight}>
                        <div className={styles.actionBtns}>
                          <button
                            onClick={() => openEditModal(product)}
                            className={`${styles.actionBtn} ${styles.editBtn}`}
                            title="Edit"
                          >
                            <Pencil style={{ width: 16, height: 16 }} />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(product._id)}
                            className={`${styles.actionBtn} ${styles.deleteBtn}`}
                            title="Delete"
                          >
                            <Trash2 style={{ width: 16, height: 16 }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className={styles.paginationWrapper}>
            <div className={styles.paginationContainer}>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className={styles.pageNavBtn}
              >
                <ChevronLeft style={{ width: 20, height: 20 }} />
              </button>

              {getPageNumbers().map((p, index) =>
                p === "..." ? (
                  <span key={`dots-${index}`} className={styles.pageDots}>…</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(Number(p))}
                    className={`${styles.pageNumBtn} ${page === p ? styles.pageNumBtnActive : ""}`}
                  >
                    {p}
                  </button>
                )
              )}

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className={styles.pageNavBtn}
              >
                <ChevronRight style={{ width: 20, height: 20 }} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ===== Add/Edit Product Modal ===== */}
      {modalOpen && (
        <div className={styles.modalOverlay} onClick={() => setModalOpen(false)}>
          <div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className={styles.modalCloseBtn}
              >
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Product Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Wireless Headphones"
                  className={styles.formInput}
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Price (฿) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="0.00"
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    placeholder="0"
                    className={styles.formInput}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Product description..."
                  rows={3}
                  className={styles.formTextarea}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Image URL</label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                  className={styles.formInput}
                />
              </div>

              {formError && (
                <div className={styles.formError}>
                  <p>{formError}</p>
                </div>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={styles.cancelBtn}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className={styles.submitBtn}
                >
                  {formLoading ? (
                    <Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} />
                  ) : editingProduct ? (
                    "Save Changes"
                  ) : (
                    "Create Product"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Delete Confirmation Modal ===== */}
      {deleteConfirm && (
        <div
          className={styles.modalOverlay}
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className={styles.deleteModal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.deleteModalIcon}>
              <Trash2 style={{ width: 32, height: 32, color: "#ef4444" }} />
            </div>
            <h3 className={styles.deleteModalTitle}>Delete Product?</h3>
            <p className={styles.deleteModalText}>
              This action cannot be undone. The product will be permanently
              removed.
            </p>
            <div className={styles.deleteModalActions}>
              <button
                onClick={() => setDeleteConfirm(null)}
                className={styles.cancelBtn}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={formLoading}
                className={styles.deleteConfirmBtn}
              >
                {formLoading ? (
                  <Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} />
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPage;
