import { redirect } from "next/navigation";

export default function LegacyAthletePage() {
  redirect("/v2/atlet");
}