import type { Metadata, Viewport } from "next";
import { Anton, Archivo } from "next/font/google";
import { ThemeProvider } from "@/shared/theme/ThemeProvider";
import "@/styles/globals.css";

const anton = Anton({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  variable: "--font-anton",
  display: "swap",
});

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fortachones Power",
  description: "Registro de rutinas y entrenamientos de gimnasio",
  // iOS: modo app a pantalla completa al abrir desde el icono de inicio (requisito de los avisos push en iPhone).
  appleWebApp: { capable: true, title: "Fortachones", statusBarStyle: "black-translucent" },
};

/* eslint-disable no-restricted-syntax -- themeColor no admite var(); duplica --bg de cada tema (globals.css) */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0d" },
    { media: "(prefers-color-scheme: light)", color: "#edeae0" },
  ],
};
/* eslint-enable no-restricted-syntax */

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${anton.variable} ${archivo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
