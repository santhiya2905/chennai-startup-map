"use client";

import maplibregl, {
  type GeoJSONSource, type LngLatBoundsLike, type Map as MapLibreMap, type MapLayerMouseEvent, type Marker, type Popup,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { initialOf, type CompanySummary } from "@/lib/shared";

export type MapBounds = { west: number; south: number; east: number; north: number };

type StartupMapProps = {
  companies: CompanySummary[];
  byRank: Map<number, CompanySummary>;
  selected: CompanySummary | null;
  onSelect: (slug: string) => void;
  onGroup: (slugs: string[]) => void;
  onBounds: (bounds: MapBounds) => void;
  /** Pixels covered by floating UI, so fly-to targets land in the visible part of the map. */
  padding: { top: number; right: number; bottom: number };
};

// OpenFreeMap: free vector tiles from OpenStreetMap data, no API key or usage cap.
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const CHENNAI: [number, number] = [80.215, 13.03];
const MAX_BOUNDS: LngLatBoundsLike = [[79.35, 12.35], [80.85, 13.75]];
const CLUSTER_MAX_ZOOM = 16;
const PURPLE = { light: "#b892da", mid: "#9665bd", deep: "#6f3d98" };

function toGeoJSON(companies: CompanySummary[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: companies.filter((company) => company.lat != null && company.lng != null).map((company) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [company.lng as number, company.lat as number] },
      properties: { slug: company.slug, rank: company.rank, logo: company.logo ? 1 : 0 },
    })),
  };
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string);

// Logos are self-hosted paths produced by the data build; every string is escaped before it reaches markup.
function logoHtml(company: CompanySummary) {
  return company.logo
    ? `<img src="${escapeHtml(company.logo)}" alt="" loading="lazy" decoding="async" draggable="false" />`
    : `<b>${escapeHtml(initialOf(company.name))}</b>`;
}

const tipHtml = (company: CompanySummary) =>
  `<strong>${escapeHtml(company.name)}</strong><span>${escapeHtml(company.sector)} · ${escapeHtml(company.area)}</span>`;

/** Quiet, warm-grey city map so the purple startup layer carries the colour. */
function styleBasemap(map: MapLibreMap) {
  const paint: [string, string, unknown][] = [
    ["background", "background-color", "#f4f2ee"],
    ["water", "fill-color", "#cddfe6"],
    ["park", "fill-color", "#e3ebdf"],
    ["landcover_wood", "fill-color", "#e3ebdf"],
    ["landuse_residential", "fill-color", "#efede8"],
    ["building", "fill-color", "#ebe8e2"],
  ];
  for (const [layer, property, value] of paint) if (map.getLayer(layer)) map.setPaintProperty(layer, property, value);
  for (const layer of map.getStyle().layers ?? []) {
    if (/boundary|country|state/.test(layer.id)) map.setLayoutProperty(layer.id, "visibility", "none");
  }
}

export default function StartupMap(props: StartupMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const ready = useRef(false);
  const latest = useRef(props);
  latest.current = props;
  const logoMarkers = useRef(new Map<string, Marker>());
  const selectedMarker = useRef<Marker | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const map = new maplibregl.Map({
      container: container.current,
      style: STYLE_URL,
      center: CHENNAI,
      zoom: window.innerWidth < 760 ? 10.2 : 11,
      minZoom: 9,
      maxZoom: 18.5,
      maxBounds: MAX_BOUNDS,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      fadeDuration: reducedMotion ? 0 : 200,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: false }, fitBoundsOptions: { maxZoom: 14 } }), "bottom-right");
    mapRef.current = map;
    const tooltip: Popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14, className: "map-tip" });

    const companyAt = (rank: unknown) => latest.current.byRank.get(Number(rank));

    // Logos are DOM markers, so only individual companies that actually have one get them.
    const syncLogos = () => {
      if (!ready.current || !map.isSourceLoaded("startups")) return;
      const next = new Map<string, Marker>();
      for (const feature of map.querySourceFeatures("startups", { filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "logo"], 1]] })) {
        const slug = String(feature.properties?.slug);
        if (next.has(slug)) continue;
        let marker = logoMarkers.current.get(slug);
        if (!marker) {
          const company = companyAt(feature.properties?.rank);
          if (!company) continue;
          const element = document.createElement("button");
          element.type = "button";
          element.className = "company-marker";
          element.innerHTML = `<span class="marker-logo">${logoHtml(company)}</span><span class="marker-tip">${tipHtml(company)}</span>`;
          element.setAttribute("aria-label", `${company.name}, ${company.area}`);
          element.addEventListener("click", (event) => {
            event.stopPropagation();
            latest.current.onSelect(company.slug);
          });
          marker = new maplibregl.Marker({ element, anchor: "center" }).setLngLat((feature.geometry as GeoJSON.Point).coordinates as [number, number]).addTo(map);
        }
        next.set(slug, marker);
      }
      for (const [slug, marker] of logoMarkers.current) if (!next.has(slug)) marker.remove();
      logoMarkers.current = next;
    };

    const reportBounds = () => {
      const bounds = map.getBounds();
      latest.current.onBounds({ west: bounds.getWest(), south: bounds.getSouth(), east: bounds.getEast(), north: bounds.getNorth() });
    };

    map.once("style.load", () => {
      styleBasemap(map);
      map.addSource("startups", {
        type: "geojson",
        data: toGeoJSON(latest.current.companies),
        cluster: true,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
        clusterRadius: 56,
        clusterMinPoints: 3,
      });
      const tier = (light: unknown, mid: unknown, deep: unknown) => ["step", ["get", "point_count"], light, 25, mid, 120, deep];
      map.addLayer({
        id: "cluster-halo", type: "circle", source: "startups", filter: ["has", "point_count"],
        paint: { "circle-color": tier(PURPLE.light, PURPLE.mid, PURPLE.deep) as never, "circle-opacity": 0.18, "circle-radius": tier(22, 28, 36) as never },
      });
      map.addLayer({
        id: "clusters", type: "circle", source: "startups", filter: ["has", "point_count"],
        paint: {
          "circle-color": tier(PURPLE.light, PURPLE.mid, PURPLE.deep) as never,
          "circle-radius": tier(14, 18, 23) as never,
          "circle-stroke-color": "#ffffff", "circle-stroke-width": 2,
        },
      });
      map.addLayer({
        id: "cluster-count", type: "symbol", source: "startups", filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-allow-overlap": true },
        paint: { "text-color": "#ffffff" },
      });
      map.addLayer({
        id: "points", type: "circle", source: "startups", filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "logo"], 0]],
        paint: { "circle-color": PURPLE.mid, "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 4, 15, 7], "circle-stroke-color": "#ffffff", "circle-stroke-width": 2 },
      });

      map.on("click", "clusters", async (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const clusterId = Number(feature.properties?.cluster_id);
        const source = map.getSource<GeoJSONSource>("startups");
        if (!source) return;
        const zoom = await source.getClusterExpansionZoom(clusterId);
        if (zoom > CLUSTER_MAX_ZOOM || map.getZoom() >= CLUSTER_MAX_ZOOM - 0.5) {
          const leaves = await source.getClusterLeaves(clusterId, 500, 0);
          latest.current.onGroup(leaves.map((leaf) => String(leaf.properties?.slug)));
        } else {
          map.easeTo({ center: (feature.geometry as GeoJSON.Point).coordinates as [number, number], zoom: zoom + 0.3, duration: 500 });
        }
      });
      map.on("click", "points", (event: MapLayerMouseEvent) => {
        const slug = event.features?.[0]?.properties?.slug;
        if (slug) latest.current.onSelect(String(slug));
      });
      map.on("mousemove", "points", (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0];
        const company = feature && companyAt(feature.properties?.rank);
        if (!company) return;
        tooltip.setLngLat((feature.geometry as GeoJSON.Point).coordinates as [number, number]).setHTML(tipHtml(company)).addTo(map);
      });
      for (const layer of ["clusters", "points"]) {
        map.on("mouseenter", layer, () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", layer, () => { map.getCanvas().style.cursor = ""; tooltip.remove(); });
      }

      ready.current = true;
      syncLogos();
      reportBounds();
    });
    map.on("render", syncLogos);
    map.on("moveend", reportBounds);

    const resize = new ResizeObserver(() => map.resize());
    resize.observe(container.current);

    return () => {
      resize.disconnect();
      for (const marker of logoMarkers.current.values()) marker.remove();
      logoMarkers.current.clear();
      ready.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready.current) return;
    for (const marker of logoMarkers.current.values()) marker.remove();
    logoMarkers.current.clear();
    map.getSource<GeoJSONSource>("startups")?.setData(toGeoJSON(props.companies));
  }, [props.companies]);

  // Selected company: its own marker above everything, and a camera move into the uncovered part of the map.
  useEffect(() => {
    const map = mapRef.current;
    selectedMarker.current?.remove();
    selectedMarker.current = null;
    const company = props.selected;
    if (!map || !company || company.lat == null || company.lng == null) return;
    const element = document.createElement("div");
    element.className = "company-marker is-active";
    element.innerHTML = `<span class="marker-logo">${logoHtml(company)}</span><span class="marker-label">${escapeHtml(company.name)}</span>`;
    selectedMarker.current = new maplibregl.Marker({ element, anchor: "center" }).setLngLat([company.lng, company.lat]).addTo(map);
    const { padding } = latest.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo({
      center: [company.lng, company.lat],
      zoom: Math.max(map.getZoom(), 15),
      padding: { top: padding.top, right: padding.right, bottom: padding.bottom, left: 0 },
      duration: reducedMotion ? 0 : 1000,
      essential: true,
    });
  }, [props.selected]);

  return <div ref={container} className="map-canvas" />;
}
