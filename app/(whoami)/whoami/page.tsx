import { notFound } from "next/navigation"
import { WhoamiPageClient } from "@/components/whoami/whoami-page-client"

export default function WhoamiPage() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <WhoamiPageClient />
}
