import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Header } from "@/components/Header";
import "./globals.css";

const display = Fraunces({ variable: "--font-display", subsets: ["latin"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "REM · Real Estate by Marion",
  description:
    "Tell Marion what home you want and get 5 matching homes a day, picked for you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <footer className="container small muted">
          © Real Estate by Marion. Listings shown are sample data for
          demonstration.
        </footer>
      </body>
    </html>
  );
}
