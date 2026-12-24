import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/noto-sans-ethiopic";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zinab — Field weather for Ethiopia",
  description: "Explore local forecasts, rainfall and soil estimates in Amharic, Afaan Oromo and English.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
