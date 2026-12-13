import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { LocaleProvider } from "@/components/LocaleProvider";
import { getAppLocale } from "@/lib/locale";
import "./globals.css";

export const metadata: Metadata = {
  title: "Palmistry | Palm Reading",
  description: "Analyze palm images and receive an encouraging traditional palm-reading view.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = getAppLocale();
  return (
    <html lang={locale === "ta" ? "ta" : "en"}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("palmistry-theme");document.documentElement.dataset.theme=t==="black"?"black":"light";var l=localStorage.getItem("palmistry-language");document.documentElement.lang=l==="ta"?"ta":"en";}catch(e){document.documentElement.dataset.theme="light";document.documentElement.lang="en";}})();`,
          }}
        />
      </head>
      <body>
        <LocaleProvider>
          <AuthProvider>{children}</AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
