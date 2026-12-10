import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Survei Psikologi Kerja | Bina Pengujian K3",
  description:
    "Sistem Pemetaan Faktor Psikososial, Skrining Kesehatan Mental (DASS-42), dan MBTI — Direktorat Pengujian, Promosi, dan Pengendalian K3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}

