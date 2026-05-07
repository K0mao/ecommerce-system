"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import useAuth from "@/hooks/useAuth/useAuth";
import { API_ENDPOINTS } from "@/lib/api";
import styles from "./Register.module.css";

const RegisterComp = () => {
  const router = useRouter();
  const { login, loading: authLoading } = useAuth();
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [tel, setTel] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !firstName.trim() || !lastName.trim() || !tel.trim() || !email.trim() || !password.trim()) {
      setError("กรุณากรอกข้อมูลให้ครบ");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.REGISTER, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          tel: tel.trim(),
          email: email.trim(),
          password,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "สมัครสมาชิกไม่สำเร็จ");
      }

      // Auto-login after register
      await login(username.trim(), password);
      router.push("/shop");
    } catch (err: any) {
      setError(err.message || "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.card}>
          <Loader2 style={{ width: 32, height: 32, color: "#6366f1", animation: "spin 1s linear infinite" }} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <h1 className={styles.title}>สมัครสมาชิก</h1>
        <p className={styles.subtitle}>สร้างบัญชีใหม่เพื่อเริ่มช้อปปิ้ง</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label>ชื่อผู้ใช้</label>
            <input
              type="text"
              placeholder="ชื่อผู้ใช้"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={styles.input}
            />
          </div>

          <div className={styles.nameRow}>
            <div className={styles.inputGroup}>
              <label>ชื่อ</label>
              <input
                type="text"
                placeholder="ชื่อ"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={styles.input}
              />
            </div>
            <div className={styles.inputGroup}>
              <label>นามสกุล</label>
              <input
                type="text"
                placeholder="นามสกุล"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label>เบอร์โทรศัพท์</label>
            <input
              type="tel"
              placeholder="0XX-XXX-XXXX"
              value={tel}
              onChange={(e) => setTel(e.target.value)}
              className={styles.input}
            />
          </div>

          <div className={styles.inputGroup}>
            <label>อีเมล</label>
            <input
              type="email"
              placeholder="example@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={styles.input}
            />
          </div>

          <div className={styles.inputGroup}>
            <label>รหัสผ่าน</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.input}
            />
          </div>

          {error && <div className={styles.errorMsg}>{error}</div>}

          <button
            type="submit"
            disabled={loading || !username || !firstName || !lastName || !tel || !email || !password}
            className={styles.button}
          >
            {loading ? (
              <Loader2 style={{ width: 18, height: 18, animation: "spin 1s linear infinite" }} />
            ) : (
              "สมัครสมาชิก"
            )}
          </button>
        </form>

        <p className={styles.footerText}>
          มีบัญชีอยู่แล้ว?{" "}
          <Link href="/login" className={styles.link}>
            เข้าสู่ระบบ
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterComp;
