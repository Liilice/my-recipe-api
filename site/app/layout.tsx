import type { Metadata } from "next";
import { Nunito_Sans, Young_Serif } from "next/font/google";
import "./globals.css";

// Mêmes polices que l'app : Young Serif pour les titres, Nunito Sans pour le reste.
const youngSerif = Young_Serif({
  variable: "--font-young-serif",
  subsets: ["latin"],
  weight: "400",
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Coup Sûr · Les plats de la semaine",
  description: "Choisis ce qui te tente, je cuisine pour le nombre de chauds.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${youngSerif.variable} ${nunitoSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
