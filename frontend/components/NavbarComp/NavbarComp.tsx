"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShoppingCart,
  User,
  LogOut,
  Package,
  Menu,
  X,
  ChevronDown,
  UserCircle,
} from "lucide-react";
import useAuth from "@/hooks/useAuth/useAuth";
import { useCart } from "@/context/CartContext";
import styles from "./Navbar.module.css";

const useWindowWidth = () => {
  const [width, setWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1024);
  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return width;
};

const NavbarComp = () => {
  const { user, logout, loading: authLoading } = useAuth();
  const { cartItems } = useCart();
  const pathname = usePathname();
  const width = useWindowWidth();
  const isMobile = width <= 768;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const isActive = (path: string) => pathname === path;

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    setMobileOpen(false);
    // ใช้ window.location.href เพื่อ reload หน้าใหม่ทั้งหมด
    // เพราะ useAuth hook ใช้ useState ภายใน — component อื่นจะยังมี user state เดิม
    window.location.href = "/shop";
  };

  if (authLoading) return null;

  // Desktop navbar
  if (!isMobile) {
    return (
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoText}>
              Shop<span className={styles.logoAccent}>Hub</span>
            </span>
          </Link>

          <div className={styles.navCenter}>
            <Link
              href="/shop"
              className={`${styles.navLink} ${isActive("/shop") ? styles.navLinkActive : ""}`}
            >
              สินค้า
            </Link>

            {user?.role === "admin" && (
              <Link
                href="/admin/products"
                className={`${styles.navLink} ${isActive("/admin/products") ? styles.navLinkActive : ""}`}
              >
                แอดมิน
              </Link>
            )}
          </div>

          <div className={styles.navRight}>
            <Link href="/cart" className={styles.cartBtn}>
              <ShoppingCart style={{ width: 20, height: 20 }} />
              {cartCount > 0 && (
                <span className={styles.cartBadge}>{cartCount}</span>
              )}
            </Link>

            {user ? (
              <div style={{ position: "relative" }}>
                <button
                  className={styles.userBtn}
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                >
                  <div className={styles.userAvatar}>
                    {user.username?.charAt(0)?.toUpperCase() || "U"}
                  </div>
                  {user.username || "User"}
                  <ChevronDown style={{ width: 14, height: 14 }} />
                </button>

                {dropdownOpen && (
                  <div className={styles.dropdown}>
                    <Link
                      href="/profile"
                      className={styles.dropdownItem}
                      onClick={() => setDropdownOpen(false)}
                    >
                      <UserCircle style={{ width: 16, height: 16 }} />
                      โปรไฟล์ของฉัน
                    </Link>
                    <Link
                      href="/orders"
                      className={styles.dropdownItem}
                      onClick={() => setDropdownOpen(false)}
                    >
                      <Package style={{ width: 16, height: 16 }} />
                      ประวัติการสั่งซื้อ
                    </Link>
                    {user.role === "admin" && (
                      <>
                        <div className={styles.dropdownDivider} />
                        <Link
                          href="/admin/orders"
                          className={styles.dropdownItem}
                          onClick={() => setDropdownOpen(false)}
                        >
                          <Package style={{ width: 16, height: 16 }} />
                          จัดการออเดอร์
                        </Link>
                        <Link
                          href="/admin/products"
                          className={styles.dropdownItem}
                          onClick={() => setDropdownOpen(false)}
                        >
                          <Package style={{ width: 16, height: 16 }} />
                          จัดการสินค้า
                        </Link>
                      </>
                    )}
                    <div className={styles.dropdownDivider} />
                    <button
                      className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`}
                      onClick={handleLogout}
                    >
                      <LogOut style={{ width: 16, height: 16 }} />
                      ออกจากระบบ
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Link href="/login" className={styles.loginBtn}>
                  เข้าสู่ระบบ
                </Link>
                <Link href="/register" className={styles.registerBtn}>
                  สมัครสมาชิก
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>
    );
  }

  // Mobile navbar
  return (
    <nav className={styles.nav}>
      <div className={styles.navInner}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoText}>
            Shop<span className={styles.logoAccent}>Hub</span>
          </span>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Link href="/cart" className={styles.cartBtn}>
            <ShoppingCart style={{ width: 20, height: 20 }} />
            {cartCount > 0 && (
              <span className={styles.cartBadge}>{cartCount}</span>
            )}
          </Link>
          <button
            className={styles.mobileMenuBtn}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? (
              <X style={{ width: 22, height: 22 }} />
            ) : (
              <Menu style={{ width: 22, height: 22 }} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div className={`${styles.mobileMenu} ${mobileOpen ? styles.mobileMenuOpen : ""}`}>
        {user && (
          <div className={styles.mobileUserSection}>
            <div className={styles.userAvatar}>
              {user.username?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div>
              <div className={styles.mobileUserName}>{user.username || "User"}</div>
              <div className={styles.mobileUserRole}>
                {user.role === "admin" ? "ผู้ดูแลระบบ" : "สมาชิก"}
              </div>
            </div>
          </div>
        )}

        <Link
          href="/shop"
          className={`${styles.mobileNavLink} ${isActive("/shop") ? styles.mobileNavActive : ""}`}
          onClick={() => setMobileOpen(false)}
        >
          สินค้า
        </Link>

        <Link
          href="/profile"
          className={`${styles.mobileNavLink} ${isActive("/profile") ? styles.mobileNavActive : ""}`}
          onClick={() => setMobileOpen(false)}
        >
          โปรไฟล์ของฉัน
        </Link>

        <Link
          href="/orders"
          className={`${styles.mobileNavLink} ${isActive("/orders") ? styles.mobileNavActive : ""}`}
          onClick={() => setMobileOpen(false)}
        >
          ประวัติการสั่งซื้อ
        </Link>

        {user?.role === "admin" && (
          <>
            <div className={styles.mobileDivider} />
            <Link
              href="/admin/orders"
              className={styles.mobileNavLink}
              onClick={() => setMobileOpen(false)}
            >
              จัดการออเดอร์
            </Link>
            <Link
              href="/admin/products"
              className={styles.mobileNavLink}
              onClick={() => setMobileOpen(false)}
            >
              จัดการสินค้า
            </Link>
          </>
        )}

        <div className={styles.mobileDivider} />

        {user ? (
          <button
            className={`${styles.mobileNavLink} ${styles.dropdownItemDanger}`}
            onClick={handleLogout}
            style={{ border: "none", background: "none", width: "100%", textAlign: "left", cursor: "pointer" }}
          >
            ออกจากระบบ
          </button>
        ) : (
          <>
            <Link
              href="/login"
              className={styles.mobileNavLink}
              onClick={() => setMobileOpen(false)}
            >
              เข้าสู่ระบบ
            </Link>
            <Link
              href="/register"
              className={styles.mobileNavLink}
              onClick={() => setMobileOpen(false)}
            >
              สมัครสมาชิก
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default NavbarComp;
