import type { Metadata } from "next";
import "./globals.css";
import ServiceWorkerRegister from "./sw-register";
import InstallPrompt from "./install-prompt";

export const metadata: Metadata = {
  title: "Sherehe - Kenyan Party Game Arena",
  description: "A bold, playful party game platform for Kenyan parties. Play Truth or Dare on a single phone passed around the group!",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="font-sans min-h-full bg-[#FAF9F6] text-black selection:bg-neo-yellow selection:text-black">
        <ServiceWorkerRegister />
        <InstallPrompt />
        {children}
      </body>
    </html>
  );
}
