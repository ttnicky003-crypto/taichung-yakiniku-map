"use client";

import { useEffect, useMemo, useState } from "react";
import type { Restaurant } from "@/lib/types";
import { formatKm, haversineKm, mapsNavUrl, priceLabel } from "@/lib/geo";

const ITEM = 52;
const RADII = [1, 2, 3, 5, 8];

export default function WheelDialog({
  open,
  restaurants,
  origin,
  onClose,
}: {
  open: boolean;
  restaurants: Restaurant[];
  origin: { lat: number; lng: number } | null;
  onClose: () => void;
}) {
  const [radius, setRadius] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Restaurant | null>(null);

  const pool = useMemo(() => {
    if (!origin || radius == null) return restaurants;
    return restaurants.filter((r) =>
      r.branches.some((b) => haversineKm(origin, b) <= radius),
    );
  }, [restaurants, origin, radius]);

  const strip = useMemo(() => {
    if (!pool.length) return [];
    const rows: Restaurant[] = [];
    for (let i = 0; i < 8; i += 1) rows.push(...pool);
    return rows;
  }, [pool]);

  useEffect(() => {
    if (!open) return;
    setOffset(0);
    setSpinning(false);
    setWinner(null);
  }, [open, radius]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const nearest = (r: Restaurant) => {
    if (!origin) return r.branches[0];
    return [...r.branches].sort(
      (a, b) => haversineKm(origin, a) - haversineKm(origin, b),
    )[0];
  };

  function spin() {
    if (!pool.length || spinning) return;
    const pick = Math.floor(Math.random() * pool.length);
    const target = pool.length * 5 + pick;
    setWinner(pool[pick]);
    setSpinning(true);
    setOffset(0);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setOffset(target * ITEM));
    });
  }

  const shown = winner ? nearest(winner) : null;

  return (
    <div className="wheel-backdrop" role="presentation" onClick={onClose}>
      <div
        className="wheel-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wheel-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="wheel-head">
          <h2 id="wheel-title">隨機輪盤</h2>
          <button type="button" className="text-btn" onClick={onClose}>
            關閉
          </button>
        </div>
        <p className="muted">
          從目前篩出來的 {restaurants.length} 間店抽一家。
          {origin
            ? " 可以只抽離你一定距離以內的店。"
            : " 先按「定位我」，才能用距離限制。"}
        </p>
        <div className="radius-row" role="group" aria-label="距離限制">
          <button
            type="button"
            className={radius == null ? "chip is-on" : "chip"}
            onClick={() => setRadius(null)}
          >
            不限距離
          </button>
          {RADII.map((km) => (
            <button
              key={km}
              type="button"
              className={radius === km ? "chip is-on" : "chip"}
              disabled={!origin}
              onClick={() => setRadius(km)}
            >
              {km} 公里內
            </button>
          ))}
        </div>
        <div className="reel" aria-live="polite">
          <div className="reel-window">
            <div
              className="reel-strip"
              style={{
                transform: `translateY(${-offset}px)`,
                transition: spinning ? "transform 3.1s cubic-bezier(.12,.62,.08,1)" : "none",
              }}
              onTransitionEnd={() => setSpinning(false)}
            >
              {strip.map((r, i) => (
                <div className="reel-item" key={`${r.id}-${i}`}>
                  {r.name}
                </div>
              ))}
              {!strip.length ? <div className="reel-item">這個範圍沒有店</div> : null}
            </div>
          </div>
        </div>
        <button type="button" className="btn primary" onClick={spin} disabled={!pool.length || spinning}>
          {spinning ? "轉著…" : "轉一下"}
        </button>
        {winner && shown && !spinning ? (
          <article className="winner">
            <p className="kicker">就這間</p>
            <h3>{winner.name}</h3>
            <p>{shown.branchName}</p>
            <p className="price">{priceLabel(winner)}</p>
            <p>{shown.address}</p>
            {origin ? <p>距離 {formatKm(haversineKm(origin, shown))}</p> : null}
            <div className="card-actions">
              <a href={winner.sourceUrl} target="_blank" rel="noopener noreferrer">
                價格來源
              </a>
              <a href={mapsNavUrl(shown.address, shown.lat, shown.lng)} target="_blank" rel="noopener noreferrer">
                Google 地圖導航
              </a>
            </div>
          </article>
        ) : null}
      </div>
    </div>
  );
}
