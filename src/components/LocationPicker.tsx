"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Language } from "@/lib/language";
import { PRESETS } from "@/lib/presets";
import { coordinates, parseSavedPlaces, placeLabel, pointPlace, samePoint, type Place, type SearchResult } from "@/lib/places";
import { useDistrict } from "@/lib/hooks/useDistrict";
import EthiopiaMap from "./EthiopiaMapDynamic";
import { Icon } from "./Icon";
import styles from "./LocationPicker.module.css";

const storageKey = "zinab.saved-places.v1";
const labels = {
  en: {
    title: "Choose a location", close: "Close", search: "Search",
    query: "Village, town or woreda", towns: "Quick picks",
    gps: "Use my location", locating: "Locating…", gpsError: "Location unavailable. Check permissions or search by name.",
    outside: "Choose a point in Ethiopia.", searching: "Searching…",
    busy: "Search is busy. Try again in a moment.", error: "Search unavailable. Try a quick pick or the map.",
    none: "No matches. Try a nearby town.", map: "Pick on map", back: "Back",
    tap: "Tap or move the map to put your field under the pin.", use: "Use this point", loading: "Loading map…",
    tileError: "Some map tiles failed to load. Check the coordinates.",
    save: "Save on this device", saved: "Saved on this device", remove: "Remove",
    storage: "This browser could not save the change.",
  },
  am: {
    title: "ቦታ ይምረጡ", close: "ዝጋ", search: "ፈልግ",
    query: "መንደር፣ ከተማ ወይም ወረዳ", towns: "ከተሞች",
    gps: "ያለሁበትን ቦታ ተጠቀም", locating: "ቦታዎን በመፈለግ ላይ…",
    gpsError: "ቦታዎ አልተገኘም። ፈቃዱን ያረጋግጡ ወይም በስም ይፈልጉ።",
    outside: "በኢትዮጵያ ውስጥ ቦታ ይምረጡ።", searching: "በመፈለግ ላይ…",
    busy: "ትንሽ ቆይተው እንደገና ይሞክሩ።", error: "ፍለጋ አልተሳካም። ከተማ ወይም ካርታውን ይምረጡ።",
    none: "ቦታው አልተገኘም። አቅራቢያ ያለ ከተማ ይሞክሩ።", map: "በካርታ ምረጥ", back: "ተመለስ",
    tap: "እርሻዎ ከምልክቱ ስር እንዲሆን ካርታውን ይንኩ ወይም ያንቀሳቅሱ።", use: "ይህን ቦታ ተጠቀም", loading: "ካርታ በመጫን ላይ…",
    tileError: "የካርታው ክፍሎች አልታዩም። የቦታውን መጋጠሚያ ያረጋግጡ።",
    save: "በዚህ መሣሪያ ላይ አስቀምጥ", saved: "በዚህ መሣሪያ ላይ የተቀመጡ", remove: "አስወግድ",
    storage: "ለውጡን ማስቀመጥ አልተቻለም።",
  },
  om: {
    title: "Bakka filadhu", close: "Cufi", search: "Barbaadi",
    query: "Ganda, magaalaa ykn aanaa", towns: "Magaalota",
    gps: "Bakka koo fayyadami", locating: "Bakka kee barbaadaa jira…",
    gpsError: "Bakki kee hin argamne. Hayyama mirkaneessi ykn maqaan barbaadi.",
    outside: "Itoophiyaa keessatti bakka filadhu.", searching: "Barbaadaa jira…",
    busy: "Yeroo muraasa booda irra deebi'i.", error: "Barbaaduun hin danda'amne. Magaalaa ykn kaartaa filadhu.",
    none: "Hin argamne. Magaalaa dhihoo yaali.", map: "Kaartaa irraa filadhu", back: "Deebi'i",
    tap: "Lafti kee mallattoo jala akka ta'u kaartaa tuqi ykn sochoosi.", use: "Bakka kana fayyadami", loading: "Kaartaa fe'aa jira…",
    tileError: "Kaartaan guutuun hin mul'anne. Bakka filatte mirkaneessi.",
    save: "Meeshaa kana irratti olkaa'i", saved: "Bakkeewwan olkaa'aman", remove: "Haqi",
    storage: "Jijjiirama olkaa'uun hin danda'amne.",
  },
};

type Props = {
  place: Place;
  onSelect: (place: Place) => void;
  language: Language;
};

type Status = "searching" | "none" | "error" | "busy" | "locating" | "gpsError" | "outside" | "storage";

export default function LocationPicker({ place, onSelect, language, label }: Props & { label: ReturnType<typeof placeLabel> }) {
  const text = labels[language];
  const title = useId();
  const modal = useRef<HTMLDialogElement>(null);
  const active = useRef<AbortController | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<Status | null>(null);
  const [saved, setSaved] = useState<Place[]>([]);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => () => active.current?.abort(), []);

  function reset() {
    active.current?.abort();
    setStatus(null);
    setResults([]);
    setShowMap(false);
  }

  function open() {
    reset();
    setQuery("");
    try {
      setSaved(parseSavedPlaces(localStorage.getItem(storageKey)));
    } catch {
      setSaved([]);
    }
    modal.current?.showModal();
  }

  function close() {
    reset();
    modal.current?.close();
  }

  function select(next: Place) {
    close();
    onSelect(next);
  }

  function updateSaved(places: Place[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(places));
      setSaved(places);
      if (status === "storage") setStatus(null);
    } catch {
      setStatus("storage");
    }
  }

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    reset();
    const controller = new AbortController();
    active.current = controller;
    setStatus("searching");
    try {
      const params = new URLSearchParams({ q: query.trim(), lang: language });
      const response = await fetch(`/api/search?${params}`, {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
      });
      if (controller.signal.aborted) return;
      if (response.status === 429) return setStatus("busy");
      if (!response.ok) throw new Error();
      const { results }: { results: SearchResult[] } = await response.json();
      if (controller.signal.aborted) return;
      setStatus(results.length ? null : "none");
      setResults(results);
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    }
  }

  function locate() {
    reset();
    if (!navigator.geolocation) return setStatus("gpsError");
    const controller = new AbortController();
    active.current = controller;
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (controller.signal.aborted) return;
        const point = pointPlace(coords.latitude, coords.longitude);
        if (point) select(point);
        else setStatus("outside");
      },
      () => {
        if (!controller.signal.aborted) setStatus("gpsError");
      },
      { timeout: 15000, maximumAge: 30000, enableHighAccuracy: true },
    );
  }

  return (
    <>
      <button type="button" className={styles.trigger} onClick={open} aria-haspopup="dialog" title={text.title}>
        <Icon name="location" size={17} />
        <span>{label.name}</span>
        <Icon name="chevron" size={15} />
      </button>
      <dialog ref={modal} aria-labelledby={title} onCancel={reset} className={styles.dialog}>
        <div className={styles.header}>
          <h2 id={title}>{text.title}</h2>
          <button type="button" onClick={close} className={styles.close} aria-label={text.close}>×</button>
        </div>
        {showMap ? (
          <MapSelection place={place} language={language} onSelect={select} onBack={() => setShowMap(false)} />
        ) : (
          <>
            <form className={styles.search} role="search" onSubmit={search}>
              <input
                type="search" value={query} placeholder={text.query} aria-label={text.query}
                autoComplete="off" minLength={2} maxLength={100} required
                onChange={(event) => { reset(); setQuery(event.target.value); }}
              />
              <button type="submit" className={styles.primary} aria-label={text.search}
                disabled={query.trim().length < 2 || status === "searching"}>
                <Icon name="search" />
              </button>
            </form>
            <div role="status" className={styles.status}>{status && text[status]}</div>
            {results.length > 0 && (
              <div className={styles.results}>
                {results.map((result, i) => (
                  <button key={i} type="button" onClick={() => select(result)}>
                    <strong>{result.name}</strong>
                    <span>{result.displayName}</span>
                  </button>
                ))}
              </div>
            )}
            <div className={styles.actions}>
              <button type="button" onClick={locate} disabled={status === "locating"}>
                <Icon name="location" size={18} /> {text.gps}
              </button>
              <button type="button" onClick={() => { reset(); setShowMap(true); }}>
                <svg aria-hidden="true" stroke="currentColor" strokeWidth="1.7" fill="none" viewBox="0 0 24 24" width="18" height="18">
                  <path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15M15 6v15" strokeLinejoin="round" />
                </svg>
                {text.map}
              </button>
            </div>
            <h3>{text.towns}</h3>
            <div className={styles.towns}>
              {PRESETS.map((town) => (
                <button type="button" key={town.id} onClick={() => select(town)} aria-current={samePoint(place, town)}>
                  {town.name}
                </button>
              ))}
            </div>
            {saved.length > 0 && (
              <>
                <h3>{text.saved}</h3>
                {saved.map((item) => (
                  <div className={styles.saved} key={`${item.lat},${item.lon}`}>
                    <button type="button" onClick={() => select(item)}>
                      {item.field && item.name.includes("° N,") ? placeLabel(item, null, language).name : item.name}
                      {item.field ? <small>{coordinates(item)}</small> : item.displayName && <small>{item.displayName}</small>}
                    </button>
                    <button type="button" aria-label={`${text.remove} ${item.name}`}
                      onClick={() => updateSaved(saved.filter((entry) => !samePoint(item, entry)))}>×</button>
                  </div>
                ))}
              </>
            )}
            {!saved.some((item) => samePoint(item, place)) && (
              <button className={styles.save} type="button" onClick={() => updateSaved([...saved, { ...place, name: label.name }])}>
                <strong>＋ {text.save}</strong>
                <span>{label.name} · {label.detail}</span>
              </button>
            )}
            <a className={styles.credit} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              © OpenStreetMap contributors
            </a>
          </>
        )}
      </dialog>
    </>
  );
}

function MapSelection({ place, language, onSelect, onBack }: Props & { onBack: () => void }) {
  const text = labels[language];
  const [point, setPoint] = useState<Place | null>();
  const district = useDistrict(point, 300);
  const label = point && placeLabel(point, district, language);
  const [failed, setFailed] = useState(false);
  const pick = useCallback((lat: number, lon: number) => setPoint(pointPlace(lat, lon)), []);
  return (
    <>
      <p>{text.tap}</p>
      <div className={styles.mapFrame}>
        <EthiopiaMap lat={place.lat} lon={place.lon}
          onTileError={() => setFailed(true)}
          onPick={pick} />
      </div>
      <div role="status" className={styles.pinLabel}>
        {point && label ? <>
          <strong>{label.name}</strong>
          <span>{label.detail}</span>
          <small>{coordinates(point)}</small>
        </> : point === undefined ? text.loading : text.outside}
      </div>
      {failed && <p className={styles.status}>{text.tileError}</p>}
      <div className={styles.actions}>
        <button type="button" onClick={onBack}>{text.back}</button>
        <button type="button" className={styles.primary} disabled={!point}
          onClick={() => point && onSelect(point)}>{text.use}</button>
      </div>
    </>
  );
}
