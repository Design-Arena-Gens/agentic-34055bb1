import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://agentic-34055bb1.vercel.app";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Dream Forge — генератор изображений",
    template: "%s | Dream Forge",
  },
  description:
    "Генератор изображений на базе открытых моделей (Hugging Face, Pollinations) с расширенными настройками.",
  openGraph: {
    title: "Dream Forge — генератор изображений",
    description:
      "Генерация изображений с помощью FLUX, SDXL и других свободных моделей. Выбирай провайдера и тонко настраивай инференс.",
    url: siteUrl,
    siteName: "Dream Forge",
    images: [
      {
        url: "/og-cover.png",
        width: 1200,
        height: 630,
        alt: "Dream Forge — генератор изображений",
      },
    ],
    locale: "ru_RU",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dream Forge — генератор изображений",
    description:
      "Запускайте бесплатные текстовые генерации изображений через Hugging Face или Pollinations прямо из браузера.",
    images: ["/og-cover.png"],
  },
  keywords: [
    "image generation",
    "stable diffusion",
    "flux schnell",
    "hugging face",
    "pollinations",
    "free ai image generator",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
