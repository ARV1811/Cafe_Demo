import type { Metadata } from "next";
import { Dancing_Script, Playfair_Display, Poppins } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Brew & Bite Cafe | Good Food. Good Mood.",
  description:
    "Artisanal wood-fired pizzas, bronze-die pasta, seared brioche burgers, specialty coffee, and effortless QR table ordering.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${playfair.variable} ${poppins.variable} ${dancingScript.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[#FFFBF7] text-[#362019]"
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
