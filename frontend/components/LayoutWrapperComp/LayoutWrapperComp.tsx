"use client";

import { usePathname } from "next/navigation";
import NavbarComp from "@/components/NavbarComp/NavbarComp";

export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // หน้าไม่ต้องมี navbar
  const hideNavbar =
    pathname === "/login" || pathname === "/register";

  return (
    <>
      {!hideNavbar && <NavbarComp />}
      {children}
    </>
  );
}