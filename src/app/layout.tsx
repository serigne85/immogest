import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ImmoGest",
  description: "Application de gestion pour agence immobilière",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
