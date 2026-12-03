import type { Metadata } from "next";
import { Great_Vibes, Inter, Playfair_Display } from "next/font/google";
import { Header } from "@/components/Header";
import "./globals.css";

const display = Playfair_Display({ variable: "--font-display", subsets: ["latin"] });
const script = Great_Vibes({ variable: "--font-script", weight: "400", subsets: ["latin"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  // Makes OpenGraph image and page URLs absolute, as link previewers need.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Real Estate by Marion · Marion Hooker",
  description:
    "Marion Hooker, real estate consultant and luxury home specialist serving Fayetteville, NC. Tell Marion what home you want and get 5 matching homes a day.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${script.variable} ${body.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container">
            <p className="footer-name">Marion Hooker</p>
            <p className="small">
              Real Estate Consultant · Luxury Home Specialist · Serving Fayetteville, NC
            </p>
            <p className="small">
              <a href="https://www.realestatebymarion.com">www.RealEstatebyMarion.com</a>
            </p>
            <p className="small footer-note">Listings shown are sample data for demonstration.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
