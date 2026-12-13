import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "கைரேகை | உள்ளங்கை வாசிப்பு",
  description: "உங்கள் உள்ளங்கை ரேகைகளைப் பார்த்து, பாரம்பரியத்தின் அடிப்படையில் ஊக்கமளிக்கும் தமிழ்ப் பார்வையைப் பெறுங்கள்.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ta">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
