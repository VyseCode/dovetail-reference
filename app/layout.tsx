import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dovetail — Research workspace",
  description: "A local, synthetic user research library and insight workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
