import LayoutWrapper from "@/components/LayoutWrapperComp/LayoutWrapperComp";
import { CartProvider } from "@/context/CartContext";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" style={{ backgroundColor: '#0f172a' }}>
      <body style={{ backgroundColor: '#0f172a', margin: 0, padding: 0 }}>
        <CartProvider>
          <LayoutWrapper>
            {children}
          </LayoutWrapper>
        </CartProvider>
      </body>
    </html>
  );
}
