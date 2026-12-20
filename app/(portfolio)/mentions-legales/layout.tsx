import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Mentions légales",
  description:
    "Mentions légales du portfolio de Yacine Hamadouche : éditeur, hébergement, propriété intellectuelle et données personnelles.",
  alternates: {
    canonical: "./",
  },
  openGraph: {
    title: "Mentions légales | Yacine Hamadouche",
    description:
      "Mentions légales du portfolio de Yacine Hamadouche : éditeur, hébergement, propriété intellectuelle et données personnelles.",
    type: "website",
    url: "https://yacine-hamadouche.me/mentions-legales",
    siteName: "Yacine Hamadouche - Portfolio",
  },
}

export default function MentionsLegalesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
