import { redirect } from "next/navigation";
import { CAFE } from "@/lib/flow";

export default function Home() {
  // Prototype landing: send visitors to the default café's store.
  redirect(`/c/${CAFE.slug}/nabi`);
}
