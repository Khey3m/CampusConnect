import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import raw from "../../campus-data/cmu.json";
import {
  Search,
  LocateFixed,
  MapPin,
  Compass,
  ArrowUpRight,
  X,
  ChevronRight,
} from "lucide-react";
type Place = {
  id: string;
  name: string;
  code: string;
  lat: number;
  lng: number;
  edited: string;
};
const all = raw.features
  .map((f) => f.properties)
  .filter((p) => p.name) as Place[];
const sorted = all.sort((a, b) => a.name.localeCompare(b.name));
const center: L.LatLngTuple = [7.86055, 125.0505];
export function CampusMap() {
  const root = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    gps = useRef<L.CircleMarker | null>(null);
  const [query, search] = useState(""),
    [choice, pick] = useState<Place | null>(null),
    [message, tell] = useState("");
  const matches = sorted.filter((p) =>
    query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) => (p.name + " " + p.code).toLowerCase().includes(word)),
  );
  function choose(p: Place) {
    pick(p);
    tell("");
    map.current?.setView([p.lat, p.lng], 19);
    requestAnimationFrame(() =>
      root.current?.scrollIntoView({ block: "start" }),
    );
  }
  useEffect(() => {
    const view = L.map(root.current!, {
      minZoom: 15,
      maxZoom: 21,
      maxBounds: [
        [7.85, 125.037],
        [7.87, 125.062],
      ],
      zoomControl: false,
    }).setView(center, 17);
    map.current = view;
    L.control.zoom({ position: "topright" }).addTo(view);
    view.attributionControl
      .setPrefix(false)
      .addAttribution(
        '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>',
      );
    const fills: Record<string, string> = {
      water: "#9bcee6",
      park: "#b8e4cf",
      building: "#c5d3df",
    };
    for (const kind of ["park", "water", "road", "trail", "building"]) {
      const features = raw.features.filter((f) => f.properties.kind === kind);
      L.geoJSON(features as unknown as GeoJSON.Feature[], {
        style: (f) => ({
          color:
            kind === "building"
              ? f?.properties.name
                ? "#147574"
                : "#94b3c3"
              : kind === "road"
                ? "white"
                : kind === "trail"
                  ? "#b3bfb4"
                  : fills[kind],
          weight: kind === "road" ? 5 : 1.2,
          dashArray: kind === "trail" ? "3 3" : undefined,
          fillColor: f?.properties.name ? "#75cbbd" : fills[kind],
          fillOpacity: 1,
        }),
        onEachFeature: (f, layer) => {
          if (f.properties.name) layer.on("click", () => choose(f.properties));
        },
      }).addTo(view);
    }
    const labels = L.layerGroup().addTo(view);
    const render = () => {
      labels.clearLayers();
      const z = view.getZoom();
      const rectangles: { x: number; y: number; w: number; h: number }[] = [];
      const priority = (p: Place) =>
        ["CISC", "Admin", "Library", "CHE", "Hospital", "Main Gate"].includes(
          p.code,
        )
          ? 0
          : p.code
            ? 1
            : 2;
      for (const p of [...sorted].sort((a, b) => priority(a) - priority(b))) {
        const xy = view.latLngToLayerPoint([p.lat, p.lng]);
        const length = (p.code || p.name).length;
        const w = Math.min(168, 22 + length * 8),
          h = length > 18 ? 54 : 28;
        const show =
          (z >= 19 || (z >= 17 && !!p.code) || priority(p) === 0) &&
          !rectangles.some(
            (r) =>
              Math.abs(r.x - xy.x) < (r.w + w) / 2 &&
              Math.abs(r.y - (xy.y - h / 2)) < (r.h + h) / 2,
          );
        if (show) rectangles.push({ x: xy.x, y: xy.y - h / 2, w, h });
        const marker = L.circleMarker([p.lat, p.lng], {
          radius: show ? 5 : 3,
          weight: 1.5,
          color: "white",
          fillColor: "#00665f",
          fillOpacity: 1,
        })
          .addTo(labels)
          .on("click", () => choose(p));
        const label = document.createElement("span");
        label.textContent = p.code || p.name;
        marker
          .bindTooltip(label, {
            permanent: !!show,
            direction: "top",
            offset: [0, -3],
            interactive: true,
          })
          .on("tooltipopen", () => {
            const el = marker.getTooltip()?.getElement();
            if (el) el.onclick = () => choose(p);
          });
      }
    };
    render();
    view.on("zoomend", render);
    const observer = new ResizeObserver(() => view.invalidateSize());
    observer.observe(root.current!);
    return () => {
      observer.disconnect();
      view.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    if (choice && map.current) {
      const marker = L.circleMarker([choice.lat, choice.lng], {
        radius: 14,
        color: "#1354cb",
        fillOpacity: 0.16,
        interactive: false,
      }).addTo(map.current);
      return () => {
        marker.remove();
      };
    }
  }, [choice]);
  function locate() {
    if (!navigator.geolocation) {
      tell("Location unavailable. Search by name instead.");
      return;
    }
    tell("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (!map.current) return;
        if (
          c.latitude < 7.852 ||
          c.latitude > 7.868 ||
          c.longitude < 125.04 ||
          c.longitude > 125.057
        ) {
          tell("Your position is outside this campus map.");
          return;
        }
        gps.current?.remove();
        gps.current = L.circleMarker([c.latitude, c.longitude], {
          radius: 8,
          color: "white",
          fillColor: "#2856fa",
          fillOpacity: 1,
        }).addTo(map.current);
        map.current.setView([c.latitude, c.longitude], 18);
        pick(null);
        tell("Your location · ±" + Math.round(c.accuracy) + " m");
      },
      () => tell("Location unavailable. You can still search the map."),
      { timeout: 9000, enableHighAccuracy: true },
    );
  }
  return (
    <div className="campus-map">
      <div className="field">
        <Search />
        <input
          aria-label="Search campus buildings"
          placeholder="Search buildings, e.g. CISC"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            pick(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches.length) choose(matches[0]);
          }}
        />
        {query && (
          <button
            className="iconbtn"
            aria-label="Clear search"
            onClick={() => {
              search("");
              pick(null);
            }}
          >
            <X />
          </button>
        )}
      </div>
      {query.trim() && !choice && (
        <div className="places suggestions">
          {matches.slice(0, 3).map((p) => (
            <button key={p.id} onClick={() => choose(p)}>
              <MapPin size={17} />
              {p.name}
              <ChevronRight size={16} />
            </button>
          ))}
          {!matches.length && (
            <p role="status">No matches. Try a shorter name.</p>
          )}
        </div>
      )}
      <div className="mapbox" ref={root} aria-label="CMU Musuan map" />
      <div className="mapactions">
        <button
          onClick={() => {
            pick(null);
            search("");
            tell("");
            map.current?.setView(center, 17);
          }}
        >
          <Compass />
          Recenter
        </button>
        <button onClick={locate}>
          <LocateFixed />
          Locate me
        </button>
      </div>
      <p role="status">{message}</p>
      {choice && (
        <div className="place-detail" aria-live="polite">
          <b>{choice.name}</b>
          <p>OSM edit · {choice.edited}</p>
          <a
            href={"https://www.openstreetmap.org/way/" + choice.id}
            target="_blank"
            rel="noreferrer"
          >
            View source <ArrowUpRight size={15} />
          </a>{" "}
          <a
            href={
              "https://www.google.com/maps/dir/?api=1&destination=" +
              choice.lat +
              "," +
              choice.lng
            }
            target="_blank"
            rel="noreferrer"
          >
            Directions <ArrowUpRight size={15} />
          </a>
        </div>
      )}
      <p className="mapnote">
        CMU Musuan · Community map from {raw.retrieved}. Names and positions may
        have changed. Points mark buildings, not entrances.
      </p>
      <h3>
        {matches.length} matching {matches.length === 1 ? "place" : "places"}
      </h3>
      {!matches.length && <p>Try a shorter name or a college abbreviation.</p>}
      <div className="places">
        {matches.map((p) => (
          <button
            key={p.id}
            aria-pressed={p === choice}
            onClick={() => choose(p)}
          >
            <MapPin size={17} />
            {p.name}
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </div>
  );
}
