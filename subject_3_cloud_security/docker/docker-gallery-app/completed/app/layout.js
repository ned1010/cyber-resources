import "./globals.css";

export const metadata = {
  title: "Image Gallery",
  description: "Upload images and watch them rotate in a slideshow.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
