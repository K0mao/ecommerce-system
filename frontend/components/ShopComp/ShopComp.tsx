"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  Star,
  Sparkles,
  X,
  LogIn,
  UserPlus,
  Search,
} from "lucide-react";
import { API_ENDPOINTS, fetchWithAuth } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import useAuth from "@/hooks/useAuth/useAuth";
import styles from "./Shop.module.css";

type Product = {
  _id: string;
  name: string;
  price: number;
  description: string;
  stock: number;
  image: string;
};

const ITEMS_PER_PAGE = 8;

const ShopComp = () => {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const { cartItems, fetchCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [loginModal, setLoginModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const carouselRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef<NodeJS.Timeout | null>(null);
  const searchTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await fetch(API_ENDPOINTS.PRODUCTS(1, 6), {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setFeaturedProducts(
            Array.isArray(data.products)
              ? data.products.slice(0, 6)
              : Array.isArray(data)
              ? data.slice(0, 6)
              : []
          );
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchFeatured();
  }, []);

  // Debounce search term
  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 400);
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [searchTerm]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const res = await fetch(
          API_ENDPOINTS.PRODUCTS(page, ITEMS_PER_PAGE, undefined, debouncedSearch || undefined),
          { credentials: "include" }
        );
        if (res.ok) {
          const data = await res.json();
          setProducts(data.products || []);
          setTotalPages(data.totalPages || 1);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [page, debouncedSearch]);

  const updateScrollButtons = useCallback(() => {
    // Could add scroll button visibility logic here
  }, []);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    updateScrollButtons();
    el.addEventListener("scroll", updateScrollButtons);
    return () => el.removeEventListener("scroll", updateScrollButtons);
  }, [updateScrollButtons]);

  useEffect(() => {
    autoScrollRef.current = setInterval(() => {
      if (carouselRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          carouselRef.current.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          carouselRef.current.scrollBy({ left: 300, behavior: "smooth" });
        }
      }
    }, 4000);
    return () => {
      if (autoScrollRef.current) clearInterval(autoScrollRef.current);
    };
  }, []);

  const scrollCarousel = (direction: "left" | "right") => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({
        left: direction === "left" ? -300 : 300,
        behavior: "smooth",
      });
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

  const handleAddToCart = (product: Product) => {
    if (!isAuthenticated) {
      setLoginModal(true);
      return;
    }
    addToCart(product);
  };

  const addToCart = async (product: Product) => {
    try {
      const qty = quantities[product._id] || 1;
      const res = await fetchWithAuth(API_ENDPOINTS.CART_ADD, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product._id, quantity: qty }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        console.error("Add to cart failed:", res.status, errData);
        throw new Error(errData.message || "Failed to add to cart");
      }
      setQuantities((prev) => ({ ...prev, [product._id]: 1 }));
      await fetchCart();
    } catch (err) {
      console.error(err);
    }
  };

  const increaseQuantity = async (productId: string) => {
    try {
      const item = cartItems.find((i) => i.product._id === productId);
      if (!item) return;
      const res = await fetchWithAuth(API_ENDPOINTS.CART_UPDATE, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: item.quantity + 1 }),
      });
      if (!res.ok) throw new Error("Failed to update cart");
      await fetchCart();
    } catch (err) {
      console.error(err);
    }
  };

  const decreaseQuantity = async (productId: string) => {
    try {
      const item = cartItems.find((i) => i.product._id === productId);
      if (!item) return;
      if (item.quantity <= 1) {
        await fetchWithAuth(API_ENDPOINTS.CART_REMOVE, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        await fetchCart();
        return;
      }
      const res = await fetchWithAuth(API_ENDPOINTS.CART_UPDATE, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: item.quantity - 1 }),
      });
      if (!res.ok) throw new Error("Failed to update cart");
      await fetchCart();
    } catch (err) {
      console.error(err);
    }
  };

  const increase = (id: string, stock: number) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.min((prev[id] || 1) + 1, stock),
    }));
  };

  const decrease = (id: string) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max((prev[id] || 1) - 1, 1),
    }));
  };

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.headerTitle}>สินค้าทั้งหมด</h1>
          <div className={styles.searchBar}>
            <Search style={{ width: 18, height: 18, color: "#94a3b8", flexShrink: 0 }} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder="ค้นหาสินค้า..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                className={styles.searchClear}
                onClick={() => setSearchTerm("")}
              >
                <X style={{ width: 16, height: 16 }} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={styles.content}>
        {/* Search active indicator */}
        {debouncedSearch && (
          <div className={styles.searchInfo}>
            ผลลัพธ์การค้นหาสำหรับ "<strong>{debouncedSearch}</strong>"
          </div>
        )}

        {/* Featured Carousel */}
        {featuredProducts.length > 0 && (
          <div className={styles.carouselSection}>
            <div className={styles.carouselLabel}>⭐ สินค้าแนะนำ</div>
            <div className={styles.carouselWrapper}>
              <button
                className={`${styles.scrollBtn} ${styles.scrollBtnLeft}`}
                onClick={() => scrollCarousel("left")}
              >
                <ChevronLeft style={{ width: 18, height: 18 }} />
              </button>
              <div className={styles.carouselTrack} ref={carouselRef}>
                {featuredProducts.map((product) => (
                  <div key={product._id} className={styles.carouselCard}>
                    <img
                      src={product.image || "https://picsum.photos/280/180"}
                      alt={product.name}
                      className={styles.carouselImage}
                    />
                    <div className={styles.carouselInfo}>
                      <div className={styles.carouselName}>{product.name}</div>
                      <div className={styles.carouselPrice}>
                        ฿{product.price.toLocaleString()}
                      </div>
                      <button
                        className={styles.carouselBtn}
                        onClick={() => handleAddToCart(product)}
                      >
                        <ShoppingCart style={{ width: 14, height: 14 }} /> เพิ่มลงตะกร้า
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                className={`${styles.scrollBtn} ${styles.scrollBtnRight}`}
                onClick={() => scrollCarousel("right")}
              >
                <ChevronRight style={{ width: 18, height: 18 }} />
              </button>
            </div>
          </div>
        )}

        {/* Loading skeleton */}
        {loading ? (
          <div className={styles.grid}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.skeletonCard}>
                <div className={`${styles.skeletonImage} skeleton`} />
                <div className={styles.skeletonBody}>
                  <div className={`${styles.skeletonLine} skeleton`} />
                  <div className={`${styles.skeletonLine} ${styles.skeletonLineShort} skeleton`} />
                  <div className={`${styles.skeletonPrice} skeleton`} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Product Grid */}
            {products.length === 0 ? (
              <div className={styles.emptyState}>
                <Sparkles size={48} />
                <h3>ยังไม่มีสินค้า</h3>
                <p>สินค้าจะถูกเพิ่มเร็ว ๆ นี้</p>
              </div>
            ) : (
              <div className={styles.grid}>
                {products.map((product) => {
                  const inCart = cartItems.find(
                    (item) => item.product._id === product._id
                  );
                  const qty = inCart ? inCart.quantity : quantities[product._id] || 1;

                  return (
                    <div key={product._id} className={styles.card}>
                      <div className={styles.cardImageWrapper}>
                        <img
                          src={product.image || "https://picsum.photos/400/300"}
                          alt={product.name}
                          className={styles.cardImage}
                        />
                        {product.stock <= 5 && product.stock > 0 && (
                          <span className={styles.cardBadge}>เหลือ {product.stock} ชิ้น</span>
                        )}
                        {product.stock === 0 && (
                          <span className={styles.cardBadge}>สินค้าหมด</span>
                        )}
                      </div>
                      <div className={styles.cardBody}>
                        <div className={styles.cardName}>{product.name}</div>
                        <div className={styles.cardDescription}>
                          {product.description}
                        </div>
                        <div className={styles.cardStock}>
                          {product.stock > 0
                            ? `สินค้าคงเหลือ ${product.stock} ชิ้น`
                            : "สินค้าหมด"}
                        </div>
                        <div className={styles.cardFooter}>
                          <span className={styles.cardPrice}>
                            ฿{product.price.toLocaleString()}
                          </span>
                          <div className={styles.cardActions}>
                            {inCart ? (
                              <div className={styles.quantityControl}>
                                <button
                                  className={styles.qtyBtn}
                                  onClick={() => decreaseQuantity(product._id)}
                                  disabled={qty <= 1}
                                >
                                  <Minus style={{ width: 14, height: 14 }} />
                                </button>
                                <span className={styles.qtyValue}>{qty}</span>
                                <button
                                  className={styles.qtyBtn}
                                  onClick={() => increaseQuantity(product._id)}
                                  disabled={qty >= product.stock}
                                >
                                  <Plus style={{ width: 14, height: 14 }} />
                                </button>
                              </div>
                            ) : (
                              <div className={styles.addSection}>
                                <div className={styles.quantityControl}>
                                  <button
                                    className={styles.qtyBtn}
                                    onClick={() => decrease(product._id)}
                                  >
                                    <Minus style={{ width: 14, height: 14 }} />
                                  </button>
                                  <span className={styles.qtyValue}>{quantities[product._id] || 1}</span>
                                  <button
                                    className={styles.qtyBtn}
                                    onClick={() => increase(product._id, product.stock)}
                                  >
                                    <Plus style={{ width: 14, height: 14 }} />
                                  </button>
                                </div>
                                <button
                                  className={styles.addToCartBtn}
                                  onClick={() => handleAddToCart(product)}
                                  disabled={product.stock === 0}
                                >
                                  <ShoppingCart style={{ width: 14, height: 14 }} /> เพิ่ม
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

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
          </>
        )}
      </div>

      {/* Login Required Modal */}
      {loginModal && (
        <div className={styles.modalOverlay} onClick={() => setLoginModal(false)}>
          <div className={styles.loginModal} onClick={(e) => e.stopPropagation()}>
            <button className={styles.modalCloseBtn} onClick={() => setLoginModal(false)}>
              <X style={{ width: 20, height: 20 }} />
            </button>
            <div className={styles.modalIcon}>
              <ShoppingCart style={{ width: 48, height: 48 }} />
            </div>
            <h2 className={styles.modalTitle}>กรุณาเข้าสู่ระบบ</h2>
            <p className={styles.modalDesc}>
              เข้าสู่ระบบก่อนจึงจะสามารถเพิ่มสินค้าลงตะกร้าได้
            </p>
            <div className={styles.modalActions}>
              <Link
                href="/login"
                className={styles.modalLoginBtn}
                onClick={() => setLoginModal(false)}
              >
                <LogIn style={{ width: 16, height: 16 }} /> เข้าสู่ระบบ
              </Link>
              <Link
                href="/register"
                className={styles.modalRegisterBtn}
                onClick={() => setLoginModal(false)}
              >
                <UserPlus style={{ width: 16, height: 16 }} /> สมัครสมาชิก
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopComp;
