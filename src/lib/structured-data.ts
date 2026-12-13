import restaurants from "@/data/restaurants.json";
import type { Restaurant } from "@/lib/types";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const data = restaurants as Restaurant[];

function priceRange(restaurant: Restaurant) {
  if (restaurant.minPrice === restaurant.maxPrice) {
    return `NT$${restaurant.minPrice}`;
  }
  return `NT$${restaurant.minPrice}-${restaurant.maxPrice}`;
}

export function buildJsonLd() {
  const branches = data.flatMap((restaurant) =>
    restaurant.branches.map((branch) => ({ restaurant, branch })),
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        inLanguage: "zh-Hant-TW",
        description: SITE_DESCRIPTION,
      },
      {
        "@type": "ItemList",
        "@id": `${SITE_URL}/#branches`,
        name: "台中燒肉分店價位",
        numberOfItems: branches.length,
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        itemListElement: branches.map(({ restaurant, branch }, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: `${restaurant.name} ${branch.branchName}`,
          item: {
            "@type": "Restaurant",
            name: restaurant.name,
            url: `${SITE_URL}/#card-${branch.id}`,
            servesCuisine: "燒肉",
            address: {
              "@type": "PostalAddress",
              streetAddress: branch.address,
              addressLocality: "臺中市",
              addressCountry: "TW",
            },
            geo: {
              "@type": "GeoCoordinates",
              latitude: branch.lat,
              longitude: branch.lng,
            },
            priceRange: priceRange(restaurant),
            additionalProperty: [
              {
                "@type": "PropertyValue",
                name: "分店",
                value: branch.branchName,
              },
              {
                "@type": "PropertyValue",
                name: "價格級距",
                value: restaurant.tiers.join("、"),
              },
              {
                "@type": "PropertyValue",
                name: "一人價位",
                value: priceRange(restaurant),
              },
            ],
          },
        })),
      },
    ],
  };
}

export function jsonLdScript() {
  return JSON.stringify(buildJsonLd()).replace(/</g, "\\u003c");
}
