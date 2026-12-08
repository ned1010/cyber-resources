import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const metadata = {
  title: "EQC Institute — Rate Limiting & DDoS Awareness Demo",
  description:
    "Animated demonstration of a server with and without a rate limiter: watch a flood of requests overwhelm an unprotected server, then see a rate limiter stop it.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Same EQC font stack as the other awareness demos */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&family=Poppins:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <SiteHeader />
        <main className="page-main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
