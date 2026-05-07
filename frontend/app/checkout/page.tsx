"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CreditCard,
  MapPin,
  Shield,
  Lock,
  ArrowLeft,
  Loader2,
  CheckCircle,
  XCircle,
  ShoppingBag,
  Package,
  Wand2,
} from "lucide-react";
import { API_ENDPOINTS } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import useAuth from "@/hooks/useAuth/useAuth";
import styles from "./Checkout.module.css";

/* eslint-disable @typescript-eslint/no-explicit-any */

declare global {
  interface Window {
    Omise: any;
  }
}

type CheckoutStep = "form" | "processing" | "success" | "failure";

const CheckoutPage = () => {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { cartItems, totalPrice, fetchCart, setCartItems } = useCart();
  const [step, setStep] = useState<CheckoutStep>("form");
  const [address, setAddress] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryMonth, setExpiryMonth] = useState("");
  const [expiryYear, setExpiryYear] = useState("");
  const [securityCode, setSecurityCode] = useState("");
  const [error, setError] = useState("");
  const [omiseKey, setOmiseKey] = useState("");
  const [omiseLoaded, setOmiseLoaded] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [mockMode, setMockMode] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    if (cartItems.length === 0 && step === "form") {
      // ไม่ redirect ทันที — รอให้ตะกร้าโหลดเสร็จก่อน
    }
  }, [cartItems, step]);

  useEffect(() => {
    const loadOmise = async () => {
      try {
        if (!document.getElementById("omise-script")) {
          const script = document.createElement("script");
          script.id = "omise-script";
          script.src = "https://cdn.omise.co/omise.js";
          script.async = true;
          document.head.appendChild(script);
          script.onload = () => setOmiseLoaded(true);
        } else {
          setOmiseLoaded(true);
        }

        const res = await fetch(API_ENDPOINTS.OMISE_PUBLIC_KEY);
        if (res.ok) {
          const data = await res.json();
          setOmiseKey(data.publicKey);
        }
      } catch {
        setError("ไม่สามารถเชื่อมต่อระบบชำระเงินได้");
      }
    };
    loadOmise();
  }, []);

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\D/g, "").slice(0, 16);
    return v.replace(/(.{4})/g, "$1 ").trim();
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCardNumber(formatCardNumber(e.target.value));
  };

  const fillMockData = () => {
    setAddress("200/115 ถ.คู้บอน แขวงท่าแร้ง เขตบางเขน กรุงเทพฯ 10220");
    setCardName("PATTARAPONG SOMBAT");
    setCardNumber("4242 4242 4242 4242");
    setExpiryMonth("12");
    setExpiryYear("28");
    setSecurityCode("123");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!address.trim()) {
      setError("กรุณากรอกที่อยู่จัดส่ง");
      return;
    }
    if (cartItems.length === 0) {
      setError("ตะกร้าว่าง");
      return;
    }

    if (!mockMode) {
      if (!cardName.trim()) {
        setError("กรุณากรอกชื่อบนบัตร");
        return;
      }
      if (cardNumber.replace(/\s/g, "").length < 13) {
        setError("หมายเลขบัตรไม่ถูกต้อง");
        return;
      }
      if (!expiryMonth || !expiryYear) {
        setError("กรุณากรอกวันหมดอายุ");
        return;
      }
      if (!securityCode || securityCode.length < 3) {
        setError("กรุณากรอก CVV/CVC");
        return;
      }
    }

    setStep("processing");

    try {
      let newOrderId: string;

      if (mockMode) {
        const checkoutRes = await fetch(API_ENDPOINTS.CHECKOUT, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address: address.trim() }),
        });

        if (!checkoutRes.ok) {
          const err = await checkoutRes.json();
          throw new Error(err.message || "ไม่สามารถสร้างออเดอร์ได้");
        }

        const orderData = await checkoutRes.json();
        newOrderId = orderData._id || orderData.order?._id;
        setOrderId(newOrderId);

        const chargeRes = await fetch(API_ENDPOINTS.PAYMENT_MOCK_CHARGE, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: newOrderId }),
        });

        if (!chargeRes.ok) {
          const err = await chargeRes.json();
          throw new Error(err.message || "ชำระเงินไม่สำเร็จ");
        }
      } else {
        if (!window.Omise || !omiseKey) {
          throw new Error("ระบบชำระเงินไม่พร้อม กรุณารีเฟรชหน้า");
        }

        window.Omise.setPublicKey(omiseKey);

        const token = await new Promise<string>((resolve, reject) => {
          window.Omise.createToken(
            "card",
            {
              card_number: cardNumber.replace(/\s/g, ""),
              expiration_month: expiryMonth.padStart(2, "0"),
              expiration_year: expiryYear.length === 2 ? `20${expiryYear}` : expiryYear,
              security_code: securityCode,
              name: cardName.trim(),
            },
            (statusCode: number, response: any) => {
              if (statusCode === 200) {
                resolve(response.id);
              } else {
                reject(new Error(response.message || "ข้อมูลบัตรไม่ถูกต้อง"));
              }
            }
          );
        });

        const checkoutRes = await fetch(API_ENDPOINTS.CHECKOUT, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address: address.trim() }),
        });

        if (!checkoutRes.ok) {
          const err = await checkoutRes.json();
          throw new Error(err.message || "ไม่สามารถสร้างออเดอร์ได้");
        }

        const orderData = await checkoutRes.json();
        newOrderId = orderData._id || orderData.order?._id;
        setOrderId(newOrderId);

        const chargeRes = await fetch(API_ENDPOINTS.PAYMENT_CHARGE, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: newOrderId, token }),
        });

        if (!chargeRes.ok) {
          const err = await chargeRes.json();
          throw new Error(err.message || "ชำระเงินไม่สำเร็จ");
        }
      }

      setCartItems([]);
      setStep("success");
    } catch (err: any) {
      setError(err.message || "เกิดข้อผิดพลาดในการชำระเงิน");
      setStep("failure");
    }
  };

  if (authLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.processingContainer}>
          <div className={styles.processingSpinner}>
            <Loader2 style={{ width: 48, height: 48, color: "#6366f1", animation: "spin 1s linear infinite" }} />
          </div>
          <h2 className={styles.processingTitle}>กำลังตรวจสอบสิทธิ์...</h2>
        </div>
      </div>
    );
  }

  if (step === "processing") {
    return (
      <div className={styles.page}>
        <div className={styles.processingContainer}>
          <div className={styles.processingSpinner}>
            <Loader2 style={{ width: 48, height: 48, color: "#6366f1", animation: "spin 1s linear infinite" }} />
          </div>
          <h2 className={styles.processingTitle}>กำลังดำเนินการชำระเงิน</h2>
          <p className={styles.processingText}>กรุณารอสักครู่ อย่าปิดหน้านี้...</p>
        </div>
      </div>
    );
  }

  if (step === "success") {
    return (
      <div className={styles.page}>
        <div className={styles.resultContainer}>
          <div className={styles.resultIcon}>
            <CheckCircle style={{ width: 64, height: 64, color: "#16a34a" }} />
          </div>
          <h1 className={styles.resultTitle}>ชำระเงินสำเร็จ!</h1>
          <p className={styles.resultText}>
            ขอบคุณสำหรับการสั่งซื้อ คำสั่งซื้อของคุณได้รับการยืนยันแล้ว
          </p>
          {orderId && (
            <p className={styles.resultOrderId}>
              หมายเลขออเดอร์: <strong>#{orderId.slice(-8)}</strong>
            </p>
          )}
          <div className={styles.resultActions}>
            <Link href="/shop" className={styles.resultBtn}>
              <ShoppingBag style={{ width: 16, height: 16 }} /> ช้อปปิ้งต่อ
            </Link>
            <Link href="/orders" className={styles.resultBtnSecondary}>
              <Package style={{ width: 16, height: 16 }} /> ดูประวัติการสั่งซื้อ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (step === "failure") {
    return (
      <div className={styles.page}>
        <div className={styles.resultContainer}>
          <div className={styles.resultIcon}>
            <XCircle style={{ width: 64, height: 64, color: "#dc2626" }} />
          </div>
          <h1 className={styles.resultTitle}>ชำระเงินไม่สำเร็จ</h1>
          <p className={styles.resultText}>{error}</p>
          <div className={styles.resultActions} style={{ marginTop: 32 }}>
            <button onClick={() => setStep("form")} className={styles.resultBtn}>
              <CreditCard style={{ width: 16, height: 16 }} /> ลองใหม่อีกครั้ง
            </button>
            <Link href="/cart" className={styles.resultBtnSecondary}>
              <ArrowLeft style={{ width: 16, height: 16 }} /> กลับไปตะกร้า
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Link href="/cart" className={styles.backLink}>
          <ArrowLeft style={{ width: 16, height: 16 }} /> กลับไปตะกร้า
        </Link>

        <div className={styles.grid}>
          {/* Left: Payment form */}
          <div className={styles.formSection}>
            <div className={styles.titleRow}>
              <h1 className={styles.pageTitle}>ชำระเงิน</h1>
              <button
                type="button"
                className={styles.mockBtn}
                onClick={fillMockData}
                title="เติมข้อมูลทดสอบ"
              >
                <Wand2 style={{ width: 14, height: 14 }} />
                เติมข้อมูลทดสอบ
              </button>
            </div>

            <form ref={formRef} onSubmit={handleSubmit}>
              {/* Address */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <MapPin style={{ width: 18, height: 18 }} />
                  <h2 className={styles.sectionTitle}>ที่อยู่จัดส่ง</h2>
                </div>
                <textarea
                  className={styles.addressInput}
                  placeholder="กรอกที่อยู่จัดส่ง เช่น 200/115 ถ.คู้บอน แขวงท่าแร้ง เขตบางเขน กรุงเทพฯ 10220"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={3}
                />
              </div>

              {/* Mock mode toggle */}
              <div className={styles.mockToggleRow}>
                <div className={styles.mockToggleInfo}>
                  <Wand2 style={{ width: 16, height: 16, color: mockMode ? "#6366f1" : "#94a3b8" }} />
                  <span className={styles.mockToggleLabel}>Mock Payment</span>
                  <span className={styles.mockToggleDesc}>
                    {mockMode ? "จำลองชำระเงิน — ไม่หักเงินจริง" : "ใช้ Omise จริง — ต้องมี Omise Keys"}
                  </span>
                </div>
                <button
                  type="button"
                  className={`${styles.mockToggle} ${mockMode ? styles.mockToggleOn : styles.mockToggleOff}`}
                  onClick={() => setMockMode(!mockMode)}
                >
                  <span className={styles.mockToggleKnob} />
                </button>
              </div>

              {/* Card form — hidden in mock mode */}
              {!mockMode && (
                <div className={styles.section}>
                  <div className={styles.sectionHeader}>
                    <CreditCard style={{ width: 18, height: 18 }} />
                    <h2 className={styles.sectionTitle}>ข้อมูลบัตรเครดิต</h2>
                    <div className={styles.secureBadge}>
                      <Lock style={{ width: 12, height: 12 }} /> ปลอดภัย
                    </div>
                  </div>

                  <div className={styles.cardForm}>
                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>ชื่อบนบัตร</label>
                      <input
                        type="text"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="PATTARAPONG SOMBAT"
                        className={styles.fieldInput}
                      />
                    </div>

                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>หมายเลขบัตร</label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        placeholder="4242 4242 4242 4242"
                        className={styles.fieldInput}
                        maxLength={19}
                      />
                    </div>

                    <div className={styles.fieldRow}>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel}>วันหมดอายุ</label>
                        <div className={styles.expiryRow}>
                          <input
                            type="text"
                            value={expiryMonth}
                            onChange={(e) =>
                              setExpiryMonth(e.target.value.replace(/\D/g, "").slice(0, 2))
                            }
                            placeholder="MM"
                            className={`${styles.fieldInput} ${styles.expiryInput}`}
                            maxLength={2}
                          />
                          <span className={styles.expirySlash}>/</span>
                          <input
                            type="text"
                            value={expiryYear}
                            onChange={(e) =>
                              setExpiryYear(e.target.value.replace(/\D/g, "").slice(0, 2))
                            }
                            placeholder="YY"
                            className={`${styles.fieldInput} ${styles.expiryInput}`}
                            maxLength={2}
                          />
                        </div>
                      </div>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel}>CVV/CVC</label>
                        <input
                          type="text"
                          value={securityCode}
                          onChange={(e) =>
                            setSecurityCode(e.target.value.replace(/\D/g, "").slice(0, 4))
                          }
                          placeholder="123"
                          className={styles.fieldInput}
                          maxLength={4}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={styles.testCardInfo}>
                    <Shield style={{ width: 14, height: 14, color: "#6366f1" }} />
                    <span>
                      ทดสอบ: ใช้บัตร <strong>4242 4242 4242 4242</strong> วันหมดอายุใดก็ได้, CVV ใดก็ได้
                    </span>
                  </div>
                </div>
              )}

              {/* Mock mode notice */}
              {mockMode && (
                <div className={styles.mockNotice}>
                  <CheckCircle style={{ width: 16, height: 16, color: "#16a34a" }} />
                  <span>กำลังใช้ Mock Mode — กรอกเฉพาะที่อยู่ กดชำระเงินได้เลย ระบบจะจำลองชำระสำเร็จ</span>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className={styles.errorBox}>
                  <XCircle style={{ width: 16, height: 16, color: "#dc2626" }} />
                  <p className={styles.errorText} style={{ margin: 0 }}>{error}</p>
                </div>
              )}

              {/* Submit button */}
              <button
                type="submit"
                disabled={(mockMode ? false : !omiseLoaded) || cartItems.length === 0}
                className={`${styles.payBtn} ${mockMode ? styles.payBtnMock : ""}`}
              >
                {mockMode ? (
                  <Wand2 style={{ width: 16, height: 16 }} />
                ) : (
                  <Lock style={{ width: 16, height: 16 }} />
                )}
                {mockMode ? "ชำระเงิน (Mock) ฿" : "ชำระเงิน ฿"}{totalPrice.toLocaleString()}
              </button>

              {!mockMode && !omiseLoaded && (
                <p className={styles.loadingText}>กำลังโหลดระบบชำระเงิน...</p>
              )}
            </form>
          </div>

          {/* Right: Order summary */}
          <div className={styles.summarySection}>
            <div className={styles.summaryCard}>
              <h2 className={styles.summaryTitle}>สรุปคำสั่งซื้อ</h2>

              <div className={styles.itemsList}>
                {cartItems.map((item) => (
                  <div key={item.product._id} className={styles.summaryItem}>
                    <img
                      src={item.product.image || "https://picsum.photos/48/48"}
                      className={styles.summaryItemImage}
                    />
                    <div className={styles.summaryItemInfo}>
                      <p className={styles.summaryItemName}>{item.product.name}</p>
                      <p className={styles.summaryItemMeta}>
                        ฿{item.product.price.toLocaleString()} × {item.quantity}
                      </p>
                    </div>
                    <p className={styles.summaryItemTotal}>
                      ฿{(item.product.price * item.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              <div className={styles.summaryDivider} />

              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>ยอดรวม ({cartItems.length} รายการ)</span>
                <span className={styles.summaryValue}>฿{totalPrice.toLocaleString()}</span>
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
            </div>

            <div className={styles.securityBadges}>
              <div className={styles.securityBadge}>
                <Shield style={{ width: 16, height: 16 }} />
                <span>SSL Encrypted</span>
              </div>
              <div className={styles.securityBadge}>
                <Lock style={{ width: 16, height: 16 }} />
                <span>Omise Payment</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
