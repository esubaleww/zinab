"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { SERVICE_BOUNDS } from "@/lib/places";
import styles from "./LocationPicker.module.css";

type Props = {
  lat: number;
  lon: number;
  onPick: (lat: number, lon: number) => void;
  onTileError: () => void;
};

function MoveHandler({ onPick }: Pick<Props, "onPick">) {
  const map = useMapEvents({
    click({ latlng }) {
      map.panTo(latlng, { animate: false });
    },
    moveend() {
      const { lat, lng } = map.getCenter();
      onPick(lat, lng);
    },
  });
  useEffect(() => {
    const { lat, lng } = map.getCenter();
    onPick(lat, lng);
  }, [map, onPick]);
  return null;
}

export default function EthiopiaMap({ lat, lon, onPick, onTileError }: Props) {
  return (
    <MapContainer
      center={[lat, lon]}
      zoom={11}
      minZoom={6}
      maxZoom={16}
      maxBounds={SERVICE_BOUNDS}
      maxBoundsViscosity={1}
      scrollWheelZoom={false}
      className={styles.map}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url={process.env.NEXT_PUBLIC_OSM_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png"}
        eventHandlers={{ tileerror: onTileError }}
      />
      <MoveHandler onPick={onPick} />
    </MapContainer>
  );
}
