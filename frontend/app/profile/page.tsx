"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, Mail, Phone, Shield, ArrowLeft, Package } from "lucide-react";
import useAuth from "@/hooks/useAuth/useAuth";
import styles from "./Profile.module.css";

const ProfilePage = () => {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push("/login");
    }
  }, [loading, isAuthenticated, router]);

  if (loading) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.loading}>กำลังโหลด...</div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className={styles.wrapper}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <Link href="/shop" className={styles.backBtn}>
            <ArrowLeft style={{ width: 18, height: 18 }} />
            กลับ
          </Link>
          <h1 className={styles.title}>โปรไฟล์ของฉัน</h1>
          <p className={styles.subtitle}>จัดการข้อมูลส่วนตัวของคุณ</p>
        </div>

        {/* Profile Card */}
        <div className={styles.card}>
          <div className={styles.avatarSection}>
            <div className={styles.avatar}>
              {user.username?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className={styles.avatarInfo}>
              <h2 className={styles.name}>
                {user.firstName && user.lastName
                  ? `${user.firstName} ${user.lastName}`
                  : user.username}
              </h2>
              <span className={styles.role}>
                <Shield style={{ width: 14, height: 14 }} />
                {user.role === "admin" ? "ผู้ดูแลระบบ" : "สมาชิก"}
              </span>
            </div>
          </div>

          <div className={styles.divider} />

          {/* Info List */}
          <div className={styles.infoList}>
            <div className={styles.infoItem}>
              <div className={styles.infoIcon}>
                <User style={{ width: 18, height: 18 }} />
              </div>
              <div className={styles.infoContent}>
                <span className={styles.infoLabel}>ชื่อผู้ใช้</span>
                <span className={styles.infoValue}>{user.username}</span>
              </div>
            </div>

            <div className={styles.infoItem}>
              <div className={styles.infoIcon}>
                <Mail style={{ width: 18, height: 18 }} />
              </div>
              <div className={styles.infoContent}>
                <span className={styles.infoLabel}>อีเมล</span>
                <span className={styles.infoValue}>{user.email || "-"}</span>
              </div>
            </div>

            <div className={styles.infoItem}>
              <div className={styles.infoIcon}>
                <Phone style={{ width: 18, height: 18 }} />
              </div>
              <div className={styles.infoContent}>
                <span className={styles.infoLabel}>เบอร์โทรศัพท์</span>
                <span className={styles.infoValue}>{user.tel || "-"}</span>
              </div>
            </div>

            {(user.firstName || user.lastName) && (
              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>
                  <User style={{ width: 18, height: 18 }} />
                </div>
                <div className={styles.infoContent}>
                  <span className={styles.infoLabel}>ชื่อ-นามสกุล</span>
                  <span className={styles.infoValue}>
                    {user.firstName || "-"} {user.lastName || "-"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Links */}
        <div className={styles.quickLinks}>
          <Link href="/orders" className={styles.quickLink}>
            <Package style={{ width: 20, height: 20 }} />
            <div>
              <div className={styles.quickLinkTitle}>ประวัติการสั่งซื้อ</div>
              <div className={styles.quickLinkDesc}>ดูคำสั่งซื้อทั้งหมดของคุณ</div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
