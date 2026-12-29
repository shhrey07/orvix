import type { Metadata, Viewport } from "next";
import { Inter, Archivo } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ServiceWorker } from "@/components/ServiceWorker";
import { InstallPrompt } from "@/components/InstallPrompt";
import { IntroSplash } from "@/components/IntroSplash";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Orvix — Discover Movies & TV Shows", template: "%s · Orvix" },
  description:
    "A cinematic home for movie, series, and anime discovery. Explore trending titles on Orvix and AniOrvix, track progress, and build your personal watchlist.",
  applicationName: "Orvix",
  authors: [{ name: "Shhrey" }],
  creator: "Shhrey",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Orvix" },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#060607",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${inter.variable} dark`}
      style={{ backgroundColor: "#060607", colorScheme: "dark" }}
    >
      <body
        className="min-h-screen flex flex-col antialiased selection:bg-white selection:text-black"
        style={{ backgroundColor: "#060607", color: "#ffffff" }}
      >
        <ThemeProvider>
          <IntroSplash />
          <Nav />
          <main className="flex-1">{children}</main>
          <Footer />
          <ServiceWorker />
          <InstallPrompt />
        </ThemeProvider>
      </body>
    </html>
  );
}
