import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { MotionRoot } from "@/components/motion";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-poppins" });

export const metadata: Metadata = {
  title: { default: "Rangkiang", template: "%s | Rangkiang" },
  description: "Latihan kato sambah dan kesiapan acara adat untuk siswa.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#a8492a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={poppins.variable}>
      <body>
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}
