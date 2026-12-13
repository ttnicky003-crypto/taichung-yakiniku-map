import YakinikuApp from "@/components/YakinikuApp";
import data from "@/data/restaurants.json";
import { jsonLdScript } from "@/lib/structured-data";
import type { Restaurant } from "@/lib/types";

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript() }} />
      <YakinikuApp restaurants={data as Restaurant[]} />
    </>
  );
}
