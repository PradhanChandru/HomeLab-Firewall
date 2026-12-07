import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import ClientProviders from "@/components/ClientProviders";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HomeLab Firewall — Enterprise SOC & Network Simulation Platform",
  description: "Enterprise-grade Cybersecurity Operations Center (SOC) dashboard and real-time network defense simulation platform.",
  keywords: ["firewall", "cybersecurity", "SOC", "network security", "threat detection", "palo alto", "suricata", "zeek", "nftables"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased bg-[#FAF9F7] text-[#101C2C] min-h-screen selection:bg-[#174E4E]/20 selection:text-[#101C2C]">
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
