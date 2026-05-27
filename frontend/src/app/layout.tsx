import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "CineGen AI — Create Cinematic Movies with AI",
  description:
    "AI-powered movie creation platform. Generate screenplays, storyboards, characters, voices, and full cinematic movies in minutes.",
  keywords: ["AI movie maker", "screenplay generator", "AI film", "cinematic AI"],
  authors: [{ name: "CineGen AI" }],
  openGraph: {
    title:       "CineGen AI",
    description: "Create cinematic movies with AI",
    type:        "website",
    siteName:    "CineGen AI",
  },
};

export const viewport: Viewport = {
  themeColor: "#7C3AED",
  width:      "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-body bg-cinegen-dark text-white antialiased`}>
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#12121A",
                color:      "#fff",
                border:     "1px solid #1E1E2E",
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
