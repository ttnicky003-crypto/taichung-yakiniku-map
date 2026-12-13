"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { BranchCard } from "@/lib/types";
import { formatKm, mapsNavUrl, priceLabel } from "@/lib/geo";

function shortTier(n: number) {
  if (n >= 10000) return "1萬";
  if (n >= 1000) {
    const v = n / 1000;
    return `${Number.isInteger(v) ? v : v.toFixed(1)}千`;
  }
  return String(n);
}

function makeIcon(active: boolean, tier: number) {
  return L.divIcon({
    className: "yk-pin-wrap",
    html: `<div class="yk-pin${active ? " is-on" : ""}">${shortTier(tier)}</div>`,
    iconSize: [52, 36],
    iconAnchor: [26, 36],
    popupAnchor: [0, -30],
  });
}

function clusterCards(cards: BranchCard[], zoom: number) {
  const degrees = 48 * (360 / (256 * 2 ** zoom));
  const used = new Set<number>();
  const groups: BranchCard[][] = [];
  for (let i = 0; i < cards.length; i += 1) {
    if (used.has(i)) continue;
    const members = [cards[i]];
    used.add(i);
    if (zoom < 16) {
      for (let j = i + 1; j < cards.length; j += 1) {
        if (used.has(j)) continue;
        if (
          Math.abs(cards[i].branch.lat - cards[j].branch.lat) < degrees &&
          Math.abs(cards[i].branch.lng - cards[j].branch.lng) < degrees
        ) {
          members.push(cards[j]);
          used.add(j);
        }
      }
    }
    groups.push(members);
  }
  return groups;
}

function displayPosition(members: BranchCard[], index: number): [number, number] {
  const card = members[index];
  if (members.length === 1) return [card.branch.lat, card.branch.lng];
  const angle = index * ((Math.PI * 2) / members.length);
  const radius = 0.00022;
  return [card.branch.lat + Math.sin(angle) * radius, card.branch.lng + Math.cos(angle) * radius];
}

function Points({
  cards,
  selectedId,
  onSelect,
}: {
  cards: BranchCard[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());

  useEffect(() => {
    const update = () => setZoom(map.getZoom());
    map.on("zoomend", update);
    return () => {
      map.off("zoomend", update);
    };
  }, [map]);

  const groups = useMemo(() => clusterCards(cards, zoom), [cards, zoom]);
  const clusterIcon = (count: number) =>
    L.divIcon({
      className: "yk-pin-wrap",
      html: `<div class="yk-cluster">${count}</div>`,
      iconSize: [42, 42],
      iconAnchor: [21, 21],
    });

  return (
    <>
      {groups.map((members) => {
        if (members.length > 1 && zoom < 16) {
          const lat = members.reduce((sum, c) => sum + c.branch.lat, 0) / members.length;
          const lng = members.reduce((sum, c) => sum + c.branch.lng, 0) / members.length;
          const key = members.map((c) => c.branch.id).join("-");
          return (
            <Marker
              key={key}
              position={[lat, lng]}
              icon={clusterIcon(members.length)}
              eventHandlers={{
                click: () => {
                  const bounds = L.latLngBounds(members.map((c) => [c.branch.lat, c.branch.lng]));
                  map.fitBounds(bounds.pad(0.35), { maxZoom: 16 });
                },
              }}
            />
          );
        }
        return members.map((card, index) => {
          const tier = Math.min(...card.restaurant.tiers);
          const active = card.branch.id === selectedId;
          return (
            <Marker
              key={card.branch.id}
              position={displayPosition(members, index)}
              icon={makeIcon(active, tier)}
              zIndexOffset={active ? 800 : 0}
              eventHandlers={{ click: () => onSelect(card.branch.id) }}
            >
              <Popup>
                <strong>{card.restaurant.name}</strong>
                <br />
                {card.branch.branchName}
                <br />
                {priceLabel(card.restaurant)}
                <br />
                {card.branch.address}
                {card.distanceKm != null ? (
                  <>
                    <br />
                    距離 {formatKm(card.distanceKm)}
                  </>
                ) : null}
                <br />
                <a
                  href={mapsNavUrl(card.branch.address, card.branch.lat, card.branch.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google 地圖導航
                </a>
              </Popup>
            </Marker>
          );
        });
      })}
    </>
  );
}

function FlyTo({
  focus,
}: {
  focus: { lat: number; lng: number; zoom: number; nonce: number } | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    map.flyTo([focus.lat, focus.lng], focus.zoom, { duration: 0.7 });
  }, [focus, map]);
  return null;
}

function FitBounds({
  points,
  token,
}: {
  points: [number, number][];
  token: string;
}) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) {
      map.setView(points[0], 15);
      return;
    }
    map.fitBounds(points, { padding: [28, 28], maxZoom: 14 });
    // token is the visible-marker identity; refit only when the set changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, map]);
  return null;
}

export default function MapView({
  cards,
  selectedId,
  onSelect,
  origin,
  focus,
}: {
  cards: BranchCard[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  origin: { lat: number; lng: number } | null;
  focus: { lat: number; lng: number; zoom: number; nonce: number } | null;
}) {
  const token = cards.map((c) => c.branch.id).join("|");
  const points = cards.map((c) => [c.branch.lat, c.branch.lng] as [number, number]);

  return (
    <MapContainer
      center={[24.16, 120.67]}
      zoom={12}
      className="map-canvas"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} token={token} />
      <FlyTo focus={focus} />
      {origin ? (
        <CircleMarker
          center={[origin.lat, origin.lng]}
          radius={9}
          pathOptions={{ color: "#1f4d3a", weight: 3, fillColor: "#d8f3e4", fillOpacity: 0.95 }}
        />
      ) : null}
      <Points cards={cards} selectedId={selectedId} onSelect={onSelect} />
    </MapContainer>
  );
}
