"use client";

import React, { useEffect, useMemo, useRef } from "react";
import maplibregl from "maplibre-gl";
import type { DistrictProperties, LayerSlug, RegionGeoJSON } from "@/types";

export interface SensorPoint {
  id: string;
  sensorCode: string;
  district: string;
  type: string;
  value: number;
  unit: string;
  lat: number;
  lng: number;
  status: string;
  recordedAt: string;
}

export interface EonetMarker {
  id: string;
  title: string;
  category: string;
  lat: number;
  lng: number;
  distanceKm: number;
  link?: string | null;
}

export type BasemapMode = "streets" | "nasa";

interface TwinMapProps {
  centerLat: number;
  centerLng: number;
  zoom: number;
  geojson: RegionGeoJSON;
  activeLayer: LayerSlug;
  selectedDistrictCode: string | null;
  sensors: SensorPoint[];
  showSensors: boolean;
  basemap: BasemapMode;
  imageryDate?: string;
  eonetEvents?: EonetMarker[];
  showEonet?: boolean;
  onSelectDistrict: (district: DistrictProperties) => void;
  onSelectSensor: (sensor: SensorPoint) => void;
}

function getFillExpression(layer: LayerSlug): maplibregl.ExpressionSpecification {
  switch (layer) {
    case "traffic":
      return [
        "interpolate", ["linear"], ["get", "trafficIndex"],
        20, "#d1fae5", 55, "#fde68a", 75, "#f59e0b", 90, "#dc2626",
      ];
    case "flood":
      return [
        "interpolate", ["linear"], ["get", "floodRisk"],
        15, "#e0f2fe", 40, "#7dd3fc", 65, "#0284c7", 85, "#1e3a8a",
      ];
    case "landuse":
      return [
        "interpolate", ["linear"], ["get", "builtLandPct"],
        20, "#d1fae5", 50, "#a7f3d0", 75, "#f59e0b", 90, "#b91c1c",
      ];
    case "density":
    default:
      return [
        "interpolate", ["linear"], ["get", "densityPerKm2"],
        1000, "#ecfdf5", 4500, "#6ee7b7", 9000, "#0d9488", 12500, "#115e59",
      ];
  }
}

function centroidOf(feature: RegionGeoJSON["features"][number]): [number, number] {
  const ring = feature.geometry.coordinates[0] ?? [];
  if (!ring.length) return [0, 0];
  const pts = ring.slice(0, -1);
  const lng = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const lat = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return [lng, lat];
}

export function TwinMap({
  centerLat,
  centerLng,
  zoom,
  geojson,
  activeLayer,
  selectedDistrictCode,
  sensors,
  showSensors,
  basemap,
  imageryDate,
  eonetEvents = [],
  showEonet = false,
  onSelectDistrict,
  onSelectSensor,
}: TwinMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const sensorMarkersRef = useRef<maplibregl.Marker[]>([]);
  const labelMarkersRef = useRef<maplibregl.Marker[]>([]);
  const eonetMarkersRef = useRef<maplibregl.Marker[]>([]);
  const onSelectDistrictRef = useRef(onSelectDistrict);
  const onSelectSensorRef = useRef(onSelectSensor);
  const geojsonRef = useRef(geojson);
  const selectedRef = useRef(selectedDistrictCode);
  const gibsUrlRef = useRef<string>("");
  const activeLayerRef = useRef<LayerSlug>(activeLayer);
  const basemapRef = useRef<BasemapMode>(basemap);

  onSelectDistrictRef.current = onSelectDistrict;
  onSelectSensorRef.current = onSelectSensor;
  geojsonRef.current = geojson;
  selectedRef.current = selectedDistrictCode;
  activeLayerRef.current = activeLayer;
  basemapRef.current = basemap;

  const renderLabels = (
    map: maplibregl.Map,
    data: RegionGeoJSON,
    selected: string | null
  ) => {
    labelMarkersRef.current.forEach((m) => m.remove());
    labelMarkersRef.current = data.features.map((f) => {
      const el = document.createElement("div");
      el.className = "district-chip";
      el.textContent = f.properties.name;
      if (f.properties.code === selected) el.classList.add("is-active");
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectDistrictRef.current(f.properties);
      });
      return new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat(centroidOf(f))
        .addTo(map);
    });
  };

  const gibsUrl = useMemo(
    () =>
      `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${imageryDate ?? "2026-12-01"}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
    [imageryDate]
  );
  gibsUrlRef.current = gibsUrl;

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: "https://tiles.openfreemap.org/styles/positron",
      center: [centerLng, centerLat],
      zoom,
      attributionControl: { compact: true },
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true }),
      "top-right"
    );

    map.on("load", () => {
      map.addSource("districts", {
        type: "geojson",
        data: geojsonRef.current as unknown as maplibregl.GeoJSONSourceSpecification["data"],
      });

      map.addLayer({
        id: "districts-fill",
        type: "fill",
        source: "districts",
        paint: {
          "fill-color": getFillExpression(activeLayerRef.current),
          "fill-opacity": basemapRef.current === "nasa" ? 0.34 : 0.52,
        },
      });

      map.addLayer({
        id: "districts-glow",
        type: "line",
        source: "districts",
        filter: ["==", ["get", "code"], selectedRef.current ?? ""],
        paint: {
          "line-color": "#0b6e5b",
          "line-width": 9,
          "line-opacity": 0.22,
          "line-blur": 6,
        },
      });

      map.addLayer({
        id: "districts-outline",
        type: "line",
        source: "districts",
        paint: {
          "line-color": [
            "case",
            ["==", ["get", "code"], selectedRef.current ?? ""],
            "#0b6e5b",
            basemapRef.current === "nasa" ? "#ffffff" : "#5b6470",
          ],
          "line-width": [
            "case",
            ["==", ["get", "code"], selectedRef.current ?? ""],
            2.6,
            1.2,
          ],
          "line-opacity": 0.95,
        },
      });

      map.addSource("nasa", {
        type: "raster",
        tiles: [gibsUrlRef.current],
        tileSize: 256,
        maxzoom: 9,
        attribution: "Imagery: NASA EOSDIS GIBS / MODIS Terra",
      });

      map.addLayer({
        id: "nasa-basemap",
        type: "raster",
        source: "nasa",
        layout: { visibility: basemapRef.current === "nasa" ? "visible" : "none" },
        paint: { "raster-opacity": 0.96 },
      });

      map.on("click", "districts-fill", (e) => {
        const feat = e.features?.[0];
        if (feat?.properties) {
          onSelectDistrictRef.current(
            feat.properties as unknown as DistrictProperties
          );
        }
      });
      map.on("mouseenter", "districts-fill", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "districts-fill", () => {
        map.getCanvas().style.cursor = "";
      });

      // Labels & NASA tiles are created as soon as the style is ready,
      // regardless of when the region/date effects run.
      renderLabels(map, geojsonRef.current, selectedRef.current);
      (map.getSource("nasa") as { setTiles?: (t: string[]) => void } | undefined)
        ?.setTiles?.([gibsUrlRef.current]);
    });

    mapRef.current = map;

    return () => {
      [...sensorMarkersRef.current, ...labelMarkersRef.current, ...eonetMarkersRef.current]
        .forEach((m) => m.remove());
      sensorMarkersRef.current = [];
      labelMarkersRef.current = [];
      eonetMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Region change: refresh source, camera, and district labels
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const update = () => {
      const src = map.getSource("districts") as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData(
          geojson as unknown as Parameters<maplibregl.GeoJSONSource["setData"]>[0]
        );
      }
      map.flyTo({ center: [centerLng, centerLat], zoom, duration: 850 });

      renderLabels(map, geojson, selectedDistrictCode);
    };

    let cancelled = false;
    let attempts = 0;
    const schedule = () => {
      if (cancelled) return;
      if (map.getSource("districts") || attempts++ > 60) {
        update();
        return;
      }
      setTimeout(schedule, 100);
    };
    schedule();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geojson, centerLat, centerLng, zoom]);

  // Refresh NASA tiles when the available imagery date changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const source = map.getSource("nasa") as
      | { setTiles: (tiles: string[]) => void }
      | undefined;
    source?.setTiles([gibsUrl]);
  }, [gibsUrl]);

  // Choropleth paint, selection outline, satellite-aware opacity
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("districts-fill")) return;

    map.setPaintProperty("districts-fill", "fill-color", getFillExpression(activeLayer));
    map.setPaintProperty(
      "districts-fill",
      "fill-opacity",
      basemap === "nasa" ? 0.34 : 0.52
    );
    map.setPaintProperty("districts-outline", "line-color", [
      "case",
      ["==", ["get", "code"], selectedDistrictCode ?? ""],
      "#0b6e5b",
      basemap === "nasa" ? "#ffffff" : "#5b6470",
    ]);
    map.setFilter("districts-glow", [
      "==",
      ["get", "code"],
      selectedDistrictCode ?? "",
    ]);
  }, [activeLayer, selectedDistrictCode, basemap]);

  // Basemap visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("nasa-basemap")) return;
    map.setLayoutProperty(
      "nasa-basemap",
      "visibility",
      basemap === "nasa" ? "visible" : "none"
    );
  }, [basemap]);

  // District label highlight
  useEffect(() => {
    labelMarkersRef.current.forEach((marker) => {
      const code = geojson.features.find(
        (f) => marker.getElement().textContent === f.properties.name
      )?.properties.code;
      marker.getElement().classList.toggle("is-active", code === selectedDistrictCode);
    });
  }, [selectedDistrictCode, geojson]);

  // IoT sensor markers — circular telemetry pins instead of plain boxes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    sensorMarkersRef.current.forEach((m) => m.remove());
    sensorMarkersRef.current = [];
    if (!showSensors) return;

    sensors.forEach((s) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = `sensor-pin sensor-${s.status}`;
      el.title = `${s.sensorCode} (${s.district}): ${s.value} ${s.unit}`;
      el.innerHTML = '<span class="sensor-core"></span>';
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectSensorRef.current(s);
      });
      sensorMarkersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([s.lng, s.lat])
          .addTo(map)
      );
    });
  }, [sensors, showSensors]);

  // NASA EONET event markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    eonetMarkersRef.current.forEach((m) => m.remove());
    eonetMarkersRef.current = [];
    if (!showEonet) return;

    eonetEvents.forEach((ev) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "eonet-pin";
      el.title = `${ev.category}: ${ev.title} · ${ev.distanceKm} km`;
      el.innerHTML = "<span>✦</span>";
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (ev.link) window.open(ev.link, "_blank", "noopener,noreferrer");
      });
      eonetMarkersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([ev.lng, ev.lat])
          .addTo(map)
      );
    });
  }, [eonetEvents, showEonet]);

  return (
    <div className="relative w-full h-[520px] lg:h-[calc(100vh-196px)] min-h-[460px] bg-[#eef0f2]">
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
