import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Politique de confidentialité du portfolio de Yacine Hamadouche : données traitées, prestataires techniques, assistant Xur et vos droits RGPD.",
  alternates: {
    canonical: "./",
  },
  openGraph: {
    title: "Politique de confidentialité | Yacine Hamadouche",
    description:
      "Politique de confidentialité du portfolio de Yacine Hamadouche : données traitées, prestataires techniques, assistant Xur et vos droits RGPD.",
    type: "website",
    url: "https://yacine-hamadouche.me/politique-de-confidentialite",
    siteName: "Yacine Hamadouche - Portfolio",
  },
}

export default function PolitiqueDeConfidentialiteLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
