"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { Restaurant } from "@/lib/types";
import {
  TIERS,
  flattenBranches,
  formatKm,
  mapsNavUrl,
  matchesPrice,
  priceLabel,
} from "@/lib/geo";
import WheelDialog from "./WheelDialog";

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="map-fallback">地圖載入中…</div>,
});

export default function YakinikuApp({ restaurants }: { restaurants: Restaurant[] }) {
  const [query, setQuery] = useState("");
  const [minIdx, setMinIdx] = useState(0);
  const [maxIdx, setMaxIdx] = useState(TIERS.length - 1);
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);
  const [wheelOpen, setWheelOpen] = useState(false);

  const minTier = TIERS[minIdx];
  const maxTier = TIERS[maxIdx];

  const filteredRestaurants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurants.filter((r) => {
      if (!matchesPrice(r, minTier, maxTier)) return false;
      if (!q) return true;
      const blob = [r.name, ...r.branches.map((b) => `${b.branchName} ${b.address}`)]
        .join(" ")
        .toLowerCase();
      return blob.includes(q);
    });
  }, [restaurants, query, minTier, maxTier]);

  const cards = useMemo(
    () => flattenBranches(filteredRestaurants, origin),
    [filteredRestaurants, origin],
  );

  useEffect(() => {
    setSelectedId(null);
  }, [query, minTier, maxTier]);

  useEffect(() => {
    if (!selectedId) return;
    const el = document.getElementById(`card-${selectedId}`);
    const pane = el?.closest(".list-pane");
    if (!el || !pane) return;
    const paneRect = pane.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    if (elRect.top < paneRect.top || elRect.bottom > paneRect.bottom) {
      pane.scrollBy({ top: elRect.top - paneRect.top - 8, behavior: "smooth" });
    }
  }, [selectedId]);

  function pickTier(index: number) {
    if (minIdx === index && maxIdx === index) {
      setMinIdx(0);
      setMaxIdx(TIERS.length - 1);
      return;
    }
    setMinIdx(index);
    setMaxIdx(index);
  }

  function locate() {
    if (!navigator.geolocation) {
      setGeoMsg("這台裝置沒有提供定位。");
      return;
    }
    setGeoBusy(true);
    setGeoMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setOrigin(next);
        setFocus({ lat: next.lat, lng: next.lng, zoom: 14, nonce: Date.now() });
        setGeoBusy(false);
        setGeoMsg("已依你的位置，由近到遠排列。");
      },
      () => {
        setGeoBusy(false);
        setGeoMsg("定位沒有成功。可以改搜店名，或直接看地圖。");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  function selectCard(id: string, lat: number, lng: number) {
    setSelectedId(id);
    setFocus({ lat, lng, zoom: 16, nonce: Date.now() });
  }

  const branchCount = cards.length;
  const shopCount = filteredRestaurants.length;

  return (
    <div className="page">
      <header className="top">
        <div>
          <p className="kicker">台中 · 一人預算</p>
          <h1>燒肉地圖</h1>
        </div>
        <p className="lede">
          依每人價格級距看店。同一家若有好幾種套餐，會出現在對應的級距裡。點清單或地圖上的點，兩邊會一起動。
        </p>
      </header>

      <section className="filters" aria-label="篩選">
        <label className="search">
          <span className="sr">搜尋店名或路名</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋店名或路名"
            enterKeyHint="search"
          />
        </label>

        <div className="chip-scroller" role="group" aria-label="價格級距">
          <button
            type="button"
            className={minIdx === 0 && maxIdx === TIERS.length - 1 ? "chip is-on" : "chip"}
            onClick={() => {
              setMinIdx(0);
              setMaxIdx(TIERS.length - 1);
            }}
          >
            全部
          </button>
          {TIERS.map((tier, index) => {
            const inside = tier >= minTier && tier <= maxTier;
            return (
              <button
                key={tier}
                type="button"
                className={inside ? "chip is-on" : "chip"}
                onClick={() => pickTier(index)}
              >
                {tier.toLocaleString("zh-Hant-TW")}
              </button>
            );
          })}
        </div>

        <div className="sliders">
          <label>
            最低 {minTier.toLocaleString("zh-Hant-TW")}
            <input
              type="range"
              min={0}
              max={TIERS.length - 1}
              value={minIdx}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMinIdx(Math.min(v, maxIdx));
              }}
              aria-valuetext={`${minTier} 元`}
            />
          </label>
          <label>
            最高 {maxTier.toLocaleString("zh-Hant-TW")}
            <input
              type="range"
              min={0}
              max={TIERS.length - 1}
              value={maxIdx}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMaxIdx(Math.max(v, minIdx));
              }}
              aria-valuetext={`${maxTier} 元`}
            />
          </label>
        </div>

        <div className="actions">
          <button type="button" className="btn" onClick={locate} disabled={geoBusy}>
            {geoBusy ? "定位中…" : "定位我"}
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => setWheelOpen(true)}
            disabled={!filteredRestaurants.length}
          >
            隨機輪盤
          </button>
        </div>
        {geoMsg ? <p className="geo-msg">{geoMsg}</p> : null}
        <p className="count">
          {shopCount} 間店 · {branchCount} 個據點
          {origin ? " · 由近到遠" : ""}
        </p>
      </section>

      <div className="workspace">
        <div className="map-pane">
          {cards.length ? (
            <MapView
              cards={cards}
              selectedId={selectedId}
              onSelect={(id) => {
                const card = cards.find((c) => c.branch.id === id);
                if (!card) return;
                selectCard(id, card.branch.lat, card.branch.lng);
              }}
              origin={origin}
              focus={focus}
            />
          ) : (
            <div className="map-fallback">這個條件底下沒有據點。</div>
          )}
        </div>

        <div className="list-pane">
          {cards.length ? (
            cards.map((card) => {
              const on = card.branch.id === selectedId;
              return (
                <article
                  key={card.branch.id}
                  id={`card-${card.branch.id}`}
                  className={on ? "card is-on" : "card"}
                >
                  <button
                    type="button"
                    className="card-hit"
                    onClick={() => selectCard(card.branch.id, card.branch.lat, card.branch.lng)}
                  >
                    <div className="card-title">
                      <h2>{card.restaurant.name}</h2>
                      {card.distanceKm != null ? (
                        <span className="dist">{formatKm(card.distanceKm)}</span>
                      ) : null}
                    </div>
                    <p className="branch-name">{card.branch.branchName}</p>
                    <p className="price">{priceLabel(card.restaurant)}</p>
                    <ul className="mini-tiers">
                      {card.restaurant.tiers.map((t) => (
                        <li key={t}>{t.toLocaleString("zh-Hant-TW")}</li>
                      ))}
                    </ul>
                    <p className="addr">{card.branch.address}</p>
                    <p className="note">{card.restaurant.priceNote}</p>
                  </button>
                  <div className="card-actions">
                    <a href={card.restaurant.sourceUrl} target="_blank" rel="noopener noreferrer">
                      {card.restaurant.sourceLabel}
                    </a>
                    <a
                      href={mapsNavUrl(card.branch.address, card.branch.lat, card.branch.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Google 地圖導航
                    </a>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="empty">
              <h2>這個預算沒有對上的店</h2>
              <p>把級距拉寬，或清掉搜尋字。價格是公開報導裡的一人價，不是今晚的菜單。</p>
            </div>
          )}
          <footer className="colophon">
            <p>
              級距 300 到 10000 元。一家店只要任一標價落在你拉的範圍裡就會出現。座標來自地址定位，導航請以 Google 地圖為準。實際價錢、公休與是否仍營業，以店家公告為準。
            </p>
          </footer>
        </div>
      </div>

      <WheelDialog
        open={wheelOpen}
        restaurants={filteredRestaurants}
        origin={origin}
        onClose={() => setWheelOpen(false)}
      />
    </div>
  );
}
