import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TimeChess RTS",
  description: "Chess-inspired asynchronous movement prototype"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
