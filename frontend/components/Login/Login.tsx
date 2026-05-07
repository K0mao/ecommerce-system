"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import useAuth from "@/hooks/useAuth/useAuth";
import styles from "./Login.module.css";

const Login = () => {
  const router = useRouter();
  const { login, loading: authLoading } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      await login(username, password);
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
        <h1 className={styles.title}>เข้าสู่ระบบ</h1>
        <p className={styles.subtitle}>ยินดีต้อนรับกลับ! กรุณาเข้าสู่ระบบ</p>

        <div className={styles.form}>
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
            onClick={handleLogin}
            disabled={loading || !username || !password}
            className={styles.button}
          >
            {loading ? (
              <Loader2 style={{ width: 18, height: 18, animation: "spin 1s linear infinite" }} />
            ) : (
              "เข้าสู่ระบบ"
            )}
          </button>
        </div>

        <p className={styles.footerText}>
          ยังไม่มีบัญชี?{" "}
          <Link href="/register" className={styles.link}>
            สมัครสมาชิก
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
