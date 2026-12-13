/**
 * Public origin for canonical, Open Graph, Twitter, JSON-LD, sitemap, and robots.
 * Override at build time with NEXT_PUBLIC_SITE_URL.
 */
const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const SITE_URL = (configured && configured.length > 0
  ? configured
  : "https://taichung-yakiniku-map.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "台中燒肉價位地圖";

export const SITE_TITLE =
  "台中燒肉價位地圖｜48 間品牌 96 家分店價位篩選與地圖定位";

export const SITE_DESCRIPTION =
  "用一人價位篩選台中燒肉。這裡收錄 48 個品牌、96 家分店，級距從 300 元到 10000 元。地圖與清單會一起更新，可搜尋店名與路名、依目前位置由近到遠排序，也能從篩選結果隨機抽一家，今晚就出發。";

export const SITE_KEYWORDS = [
  "台中燒肉",
  "台中燒肉地圖",
  "台中燒肉價位",
  "燒肉價格級距",
  "台中燒肉分店",
  "一人燒肉",
  "燒肉篩選",
];
