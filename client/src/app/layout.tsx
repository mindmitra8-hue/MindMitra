import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import FloatingChat from "@/components/FloatingChat";

const outfit = Outfit({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Mind Mitra | Your Sanctuary for Mental Peace",
  description:
    "A judgment-free space for mental wellness. Express yourself through text, voice, or video. Track your emotional journey and find balance with personalized support.",
  keywords: [
    "mental health",
    "emotional support",
    "wellness",
    "anonymous chat",
    "mood tracking",
    "self-care",
  ],
  openGraph: {
    title: "Mind Mitra | Your Sanctuary for Mental Peace",
    description:
      "A judgment-free space for mental wellness. Express yourself and find balance.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
        />
      </head>
      <body className={`${outfit.variable} ${plusJakarta.variable}`}>
        <div className="grain-overlay" aria-hidden="true" />
        <Navbar />
        {children}
        <FloatingChat />
      </body>
    </html>
  );
}
