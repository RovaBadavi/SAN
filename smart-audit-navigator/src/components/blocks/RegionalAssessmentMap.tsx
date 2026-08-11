import * as React from "react";
import { Loader2, MapPin, Navigation, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { navigate } from "@/lib/navigation";
import { getMapLocations } from "@/services/mapService";
import type { MapLocation } from "@/types";
import { StatusBadge } from "./shared";

const project = (latitude: number, longitude: number) => ({
  x: ((longitude + 180) / 360) * 1000,
  y: ((90 - latitude) / 180) * 480,
});

const markerColor = (location: MapLocation) => {
  if (location.status === "High Risk") return "#e11d48";
  if (location.status === "Completed") return "#059669";
  if (location.status === "Report Ready") return "#7c3aed";
  if (location.status === "In Progress") return "#2563eb";
  return location.sector === "CPG" ? "#d97706" : location.sector === "Water" ? "#0891b2" : location.sector === "E&C" ? "#7c3aed" : "#0f766e";
};

function StaticWorldMap({ locations, selected, onSelect }: { locations: MapLocation[]; selected?: string; onSelect: (location: MapLocation) => void }) {
  return (
    <div className="absolute inset-0 h-full w-full overflow-hidden rounded-xl border bg-gradient-to-br from-slate-100 via-blue-50 to-emerald-50 dark:from-slate-950 dark:via-blue-950/45 dark:to-emerald-950/35">
      <svg viewBox="0 0 1000 480" preserveAspectRatio="xMidYMid meet" className="h-full w-full" role="img" aria-label="Static regional engagement world map">
        <defs>
          <linearGradient id="san-map-land" x1="0" x2="1"><stop offset="0" stopColor="#5f8f82" stopOpacity=".24" /><stop offset="1" stopColor="#4d7e9e" stopOpacity=".28" /></linearGradient>
          <filter id="san-pin-shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity=".25" /></filter>
        </defs>
        <rect width="1000" height="480" fill="transparent" />
        <g fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth="1" className="text-slate-700 dark:text-slate-200">
          {[80, 160, 240, 320, 400].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} />)}
          {[125, 250, 375, 500, 625, 750, 875].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="480" />)}
        </g>
        <g fill="url(#san-map-land)" stroke="#4d7e72" strokeOpacity=".45" strokeWidth="1.6">
          <path d="M66 105 117 65l90 4 46 28 53 2 39 42-31 29-16 43-45 31-58-9-27-39-72-14-27-35Z" />
          <path d="m242 250 41 19 30 45-10 52-29 58-24-18-8-65-23-49Z" />
          <path d="m422 108 42-29 66 1 30 21 55-2 61 29 75-1 73 41-18 35-71 10-31 30-54-4-28 21-53-19-33 12-44-23-36-1-36-30 18-36-23-20Z" />
          <path d="m506 247 60 12 51 33 8 64-29 68-56-2-32-51-14-63Z" />
          <path d="m807 321 48-23 62 23 19 42-33 33-68-4-39-32Z" />
          <path d="m873 156 27-13 33 14-6 31-39 3Z" />
        </g>
        {locations.map((location) => {
          const point = project(location.latitude, location.longitude);
          const active = selected === location.id;
          const color = markerColor(location);
          return (
            <g
              key={location.id}
              transform={`translate(${point.x} ${point.y})`}
              role="button"
              tabIndex={0}
              aria-label={`${location.country}, ${location.sector}, ${location.engagementCount} engagements`}
              onClick={() => onSelect(location)}
              onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && onSelect(location)}
              className="cursor-pointer outline-none"
              filter="url(#san-pin-shadow)"
            >
              <circle r={active ? 10 : 8} fill="white" stroke={color} strokeWidth={active ? 3 : 2} />
              <circle r={active ? 4.5 : 3.8} fill={color} />
              <rect x="9" y="-15" width={location.sector === "Water" ? 52 : 38} height="18" rx="6" className="fill-white/90 stroke-slate-300 dark:fill-slate-900/90 dark:stroke-slate-700" />
              <text x="15" y="-3" className="fill-slate-800 text-[11px] font-bold dark:fill-slate-100">{location.sector}</text>
            </g>
          );
        })}
      </svg>
      <div className="absolute bottom-3 left-3 rounded-lg border bg-card/92 px-3 py-2 text-[0.7rem] text-muted-foreground shadow-sm backdrop-blur">
        <span className="mr-3"><span className="mr-1 inline-block h-2 w-2 rounded-full bg-blue-600" />Active</span>
        <span className="mr-3"><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-600" />Completed</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-rose-600" />High risk</span>
      </div>
    </div>
  );
}

type GoogleMapStatus = "idle" | "loading" | "ready" | "error";

function GoogleMapLayer({ locations, onSelect, onStatus }: { locations: MapLocation[]; onSelect: (location: MapLocation) => void; onStatus: (status: GoogleMapStatus) => void }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();

  React.useEffect(() => {
    if (!key || !ref.current) {
      onStatus("idle");
      return;
    }

    let cancelled = false;
    let timeout = window.setTimeout(() => {
      if (!cancelled) onStatus("error");
    }, 9_000);
    const previousAuthFailure = (window as any).gm_authFailure;
    (window as any).gm_authFailure = () => {
      if (!cancelled) onStatus("error");
      if (typeof previousAuthFailure === "function") previousAuthFailure();
    };
    onStatus("loading");

    const createMap = () => {
      try {
        const google = (window as any).google;
        if (!google?.maps || !ref.current || cancelled) {
          if (!cancelled) onStatus("error");
          return;
        }
        const isDark = document.documentElement.classList.contains("dark");
        const map = new google.maps.Map(ref.current, {
          center: { lat: 20, lng: 20 },
          zoom: 2,
          minZoom: 2,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          gestureHandling: "cooperative",
          backgroundColor: isDark ? "#0f1c20" : "#e9f3f2",
          styles: isDark ? [
            { elementType: "geometry", stylers: [{ color: "#18272c" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#c4d4d2" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#18272c" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#0d202b" }] },
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] },
          ] : [
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] },
          ],
        });
        locations.forEach((location) => {
          const marker = new google.maps.Marker({
            position: { lat: location.latitude, lng: location.longitude },
            map,
            title: `${location.country} · ${location.sector}`,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: markerColor(location),
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
              scale: 6,
            },
          });
          marker.addListener("click", () => onSelect(location));
        });
        window.clearTimeout(timeout);
        onStatus("ready");
      } catch (error) {
        console.error("Google Maps could not be initialized; using the local static map.", error);
        if (!cancelled) onStatus("error");
      }
    };

    if ((window as any).google?.maps) {
      createMap();
    } else {
      const existing = document.querySelector<HTMLScriptElement>("script[data-san-google-maps]");
      if (existing) {
        existing.addEventListener("load", createMap, { once: true });
        existing.addEventListener("error", () => !cancelled && onStatus("error"), { once: true });
      } else {
        const script = document.createElement("script");
        script.dataset.sanGoogleMaps = "true";
        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}`;
        script.async = true;
        script.defer = true;
        script.addEventListener("load", createMap, { once: true });
        script.addEventListener("error", () => !cancelled && onStatus("error"), { once: true });
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      (window as any).gm_authFailure = previousAuthFailure;
    };
  }, [key, locations, onSelect, onStatus]);

  if (!key) return null;
  return <div ref={ref} className="absolute inset-0 h-full w-full rounded-xl" aria-label="Google Maps regional engagement view" />;
}

export default function RegionalAssessmentMap() {
  const locations = React.useMemo(() => getMapLocations(), []);
  const [selected, setSelected] = React.useState<MapLocation | undefined>(locations[0]);
  const [googleStatus, setGoogleStatus] = React.useState<GoogleMapStatus>(import.meta.env.VITE_GOOGLE_MAPS_API_KEY ? "loading" : "idle");
  const hasGoogleKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim());
  const handleSelect = React.useCallback((location: MapLocation) => setSelected(location), []);
  const handleGoogleStatus = React.useCallback((status: GoogleMapStatus) => setGoogleStatus(status), []);
  const showGoogle = hasGoogleKey && googleStatus === "ready";

  return (
    <Card className="overflow-hidden border-t-2 border-t-cyan-500">
      <CardHeader className="bg-gradient-to-r from-cyan-50/80 via-blue-50/55 to-card pb-3 dark:from-cyan-950/25 dark:via-blue-950/20 dark:to-card">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div><CardTitle>Regional engagement map</CardTitle><p className="mt-1 text-xs text-muted-foreground">Sector, focus area, engagement mix, status, and local operating context.</p></div>
          <Badge variant={showGoogle ? "success" : googleStatus === "loading" ? "info" : "outline"}><Navigation className="mr-1.5 h-3.5 w-3.5" />{showGoogle ? "Google Maps" : googleStatus === "loading" ? "Loading Google Maps" : "Static map fallback"}</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="relative h-[400px] min-h-[400px] w-full overflow-hidden rounded-xl">
            <StaticWorldMap locations={locations} selected={selected?.id} onSelect={handleSelect} />
            {hasGoogleKey ? <div className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${showGoogle ? "opacity-100" : "pointer-events-none opacity-0"}`}><GoogleMapLayer locations={locations} onSelect={handleSelect} onStatus={handleGoogleStatus} /></div> : null}
            {googleStatus === "loading" ? <div className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-2 rounded-lg border bg-card/92 px-3 py-2 text-xs font-medium shadow-sm backdrop-blur"><Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />Loading map service; static map remains available</div> : null}
            {googleStatus === "error" ? <div className="pointer-events-none absolute right-3 top-3 rounded-lg border border-amber-200 bg-amber-50/92 px-3 py-2 text-xs font-medium text-amber-800 shadow-sm backdrop-blur dark:border-amber-900 dark:bg-amber-950/85 dark:text-amber-200">Google Maps unavailable · static map active</div> : null}
            {!locations.length ? <div className="absolute inset-0 flex items-center justify-center bg-card/58 p-4 backdrop-blur-[2px]"><div className="max-w-md rounded-xl border bg-card p-5 text-center shadow-soft"><MapPin className="mx-auto h-7 w-7 text-primary" /><p className="mt-2 font-semibold">No engagement locations yet</p><p className="mt-1 text-sm leading-5 text-muted-foreground">The world map remains visible and ready for the first locally saved engagement.</p><div className="mt-4 flex flex-wrap justify-center gap-2"><Button size="sm" onClick={() => navigate("#/new-assessment")}><PlusCircle className="mr-1 h-4 w-4" />Start Assessment</Button><Button size="sm" variant="outline" onClick={() => navigate("#/discovery-workshop/new")}>Start Workshop</Button></div></div></div> : null}
          </div>

          <div className="min-h-[400px] rounded-xl border bg-gradient-to-b from-slate-50/80 to-card p-4 dark:from-slate-900/50 dark:to-card">
            {selected ? (
              <div className="space-y-4">
                <div><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{selected.region}</p><h3 className="mt-1 text-lg font-semibold">{selected.country}</h3></div><StatusBadge status={selected.status} /></div><div className="mt-2 flex flex-wrap gap-2"><Badge variant="secondary">{selected.sector}</Badge>{selected.subSegments?.map((focus) => <Badge key={focus} variant="info">{focus}</Badge>)}<Badge variant="outline">{selected.engagementCount} engagement{selected.engagementCount === 1 ? "" : "s"}</Badge></div></div>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-blue-200/60 bg-blue-50/60 p-3 dark:border-blue-900/50 dark:bg-blue-950/20"><dt className="text-muted-foreground">Assessments</dt><dd className="mt-1 text-lg font-semibold">{selected.assessmentCount}</dd></div>
                  <div className="rounded-lg border border-amber-200/60 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/20"><dt className="text-muted-foreground">Workshops</dt><dd className="mt-1 text-lg font-semibold">{selected.workshopCount}</dd></div>
                  <div className="rounded-lg border border-emerald-200/60 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20"><dt className="text-muted-foreground">Average score</dt><dd className="mt-1 text-lg font-semibold">{selected.averageScore?.toFixed(1) ?? "—"}</dd></div>
                  <div className="rounded-lg border border-violet-200/60 bg-violet-50/60 p-3 dark:border-violet-900/50 dark:bg-violet-950/20"><dt className="text-muted-foreground">Latest date</dt><dd className="mt-1 font-semibold">{formatDate(selected.latestDate)}</dd></div>
                </dl>
                <div className="rounded-lg border border-rose-200/60 bg-rose-50/55 p-3 dark:border-rose-900/50 dark:bg-rose-950/20"><p className="text-[0.72rem] font-semibold uppercase tracking-wide text-muted-foreground">Main gap / risk</p><p className="mt-1 text-xs leading-5">{selected.mainRisk ?? "No priority risk is currently flagged for this location."}</p></div>
                <Button variant="outline" className="w-full" onClick={() => navigate("#/engagements")}><MapPin className="mr-2 h-4 w-4" />Open regional engagements</Button>
              </div>
            ) : <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center"><MapPin className="h-8 w-8 text-primary" /><p className="mt-3 font-semibold">Select a map marker</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Open regional context without sending client notes, transcripts, or assessment content to the map service.</p></div>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
