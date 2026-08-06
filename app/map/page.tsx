import { permanentRedirect } from "next/navigation";
import { defaultPublishedCity } from "@/lib/demeter/catalog";

export default function MapPage() {
  permanentRedirect(`/city/${defaultPublishedCity().slug}/map`);
}
