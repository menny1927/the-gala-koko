import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const STYLE_URL = "/map/tomtom-mono-dark.json";
const RASTER_TILE_URL =
  "https://api.tomtom.com/maps/orbis/display/raster/tile/{z}/{x}/{y}?apiVersion=2&style=street-dark&tileSize=512&geopoliticalView=Unified";

const KOKO = { lng: -0.1417, lat: 51.5344 };
const ROYAL_ALBERT_HALL = { lng: -0.1774, lat: 51.501 };

// Camera keyframes across the pinned scroll: wide London, then both venues
// framed, then a fly-in to KOKO.
const CAMERA = [
  { at: 0, lng: -0.1596, lat: 51.5177, zoom: 10.8 },
  { at: 0.45, lng: -0.1596, lat: 51.5177, zoom: 12.5 },
  { at: 0.78, lng: KOKO.lng, lat: KOKO.lat, zoom: 14.9 },
  { at: 1, lng: KOKO.lng, lat: KOKO.lat, zoom: 15.7 },
];

const smooth = (x) => x * x * (3 - 2 * x);

const authenticateUrl = (url, key) =>
  `${url}${url.includes("?") ? "&" : "?"}key=${encodeURIComponent(key)}`;

const baseMapStyle = (style, key) => {
  const { sprite: _sprite, glyphs: _glyphs, ...base } = style;
  const vectorTiles = style.sources.vectorTiles;

  return {
    ...base,
    // Map Maker exports may include empty navigation/search data and optional
    // traffic, satellite and terrain sources. The location scene only needs the
    // authored basemap; removing the rest keeps its first paint fast and avoids
    // an optional source holding the style in a perpetual loading state.
    sources: {
      vectorTiles: {
        ...vectorTiles,
        tiles: vectorTiles.tiles.map((url) => authenticateUrl(url, key)),
      },
    },
    // Labels in the export depend on a very large combined TomTom sprite. The
    // page supplies its own venue labels, so retaining the authored fills and
    // linework gives us the intended look with a much faster first render.
    layers: style.layers.filter(
      (layer) =>
        layer.type !== "symbol" &&
        (layer.type === "background" || !layer.source || layer.source === "vectorTiles")
    ),
  };
};

const rasterFallbackStyle = (key) => ({
  version: 8,
  sources: {
    tomtomRaster: {
      type: "raster",
      tiles: [authenticateUrl(RASTER_TILE_URL, key)],
      tileSize: 512,
      minzoom: 0,
      maxzoom: 22,
    },
  },
  layers: [{ id: "tomtom-raster", type: "raster", source: "tomtomRaster" }],
});

const cameraAt = (progress) => {
  let a = CAMERA[0];
  let b = CAMERA[CAMERA.length - 1];

  for (let i = 0; i < CAMERA.length - 1; i += 1) {
    if (progress >= CAMERA[i].at && progress <= CAMERA[i + 1].at) {
      a = CAMERA[i];
      b = CAMERA[i + 1];
      break;
    }
  }

  const span = b.at - a.at;
  const t = span <= 0 ? 0 : smooth((progress - a.at) / span);

  return {
    center: [a.lng + (b.lng - a.lng) * t, a.lat + (b.lat - a.lat) * t],
    zoom: a.zoom + (b.zoom - a.zoom) * t,
  };
};

const buildMarker = (variant, label) => {
  const root = document.createElement("div");
  root.className = `koko-marker koko-marker-${variant}`;
  root.style.opacity = "0";

  const icon = document.createElement("span");
  icon.className = "koko-marker-icon";

  const text = document.createElement("p");
  text.className = "koko-marker-label";
  text.textContent = label;

  root.append(icon, text);
  return root;
};

export async function initKokoLiveMap(koko, mapEl) {
  const key = mapEl.dataset.tomtomKey;
  if (!key) return;

  const status = koko.querySelector("[data-koko-map-status]");
  const setStatus = (message) => {
    const text = status?.querySelector("p");
    if (text) text.textContent = message;
  };

  // maplibre-gl v6 ships named exports only — there is no default export.
  const [maplibregl, style] = await Promise.all([
    import("maplibre-gl"),
    fetch(STYLE_URL).then((response) => {
      if (!response.ok) throw new Error(`TomTom style could not be loaded (${response.status})`);
      return response.json();
    }),
  ]);

  const map = new maplibregl.Map({
    container: mapEl,
    style: baseMapStyle(style, key),
    center: [CAMERA[0].lng, CAMERA[0].lat],
    zoom: CAMERA[0].zoom,
    interactive: false, // never swallow page scroll
    attributionControl: false,
    fadeDuration: 0,
    // TomTom recommends header authentication. Worker-fetched tile templates
    // also carry the same public browser key for renderer compatibility.
    transformRequest: (url) =>
      url.startsWith("https://api.tomtom.com/")
        ? { url, headers: { "TomTom-Api-Key": key } }
        : { url },
  });

  let mapErrorCount = 0;
  const onMapError = ({ error }) => {
    mapErrorCount += 1;
    koko.dataset.mapErrors = String(mapErrorCount);
    if (mapErrorCount <= 3) {
      const message = (error?.message ?? "TomTom resource failed to load").replace(
        /([?&]key=)[^&\s]+/gi,
        "$1[redacted]"
      );
      console.warn(`[koko-map] ${message}`);
    }
  };
  map.on("error", onMapError);

  const kokoMarkerEl = buildMarker(1, "KOKO Theatre");
  const rahMarkerEl = buildMarker(2, "Royal Albert Hall");

  new maplibregl.Marker({ element: kokoMarkerEl, anchor: "left" })
    .setLngLat([KOKO.lng, KOKO.lat])
    .addTo(map);
  new maplibregl.Marker({ element: rahMarkerEl, anchor: "left" })
    .setLngLat([ROYAL_ALBERT_HALL.lng, ROYAL_ALBERT_HALL.lat])
    .addTo(map);

  let isReady = false;
  let vectorTimer;
  let fallbackTimer;

  const markReady = () => {
    if (isReady) return;
    isReady = true;
    window.clearTimeout(vectorTimer);
    window.clearTimeout(fallbackTimer);

    // Drop TomTom's own POI pins so they don't sit under ours. Some exported
    // styles include optional visualization layers, hence the defensive checks.
    map.getStyle().layers?.forEach(({ id }) => {
      if (/poi/i.test(id) && map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
    });

    koko.classList.remove("is-map-fallback");
    koko.classList.add("is-map-ready");
    setStatus("London map ready");
  };

  const onSourceData = ({ sourceId, sourceDataType, isSourceLoaded }) => {
    if (sourceId === "tomtomRaster" && sourceDataType === "content") markReady();
    if (
      sourceId === "vectorTiles" &&
      sourceDataType === "content" &&
      isSourceLoaded &&
      map.areTilesLoaded()
    ) markReady();
  };
  map.on("sourcedata", onSourceData);

  vectorTimer = window.setTimeout(() => {
    if (isReady) return;
    setStatus("Loading London overview");
    map.setStyle(rasterFallbackStyle(key));

    fallbackTimer = window.setTimeout(() => {
      if (isReady) return;
      koko.classList.add("is-map-fallback");
      setStatus("Live map unavailable — showing the location overview");
    }, 7000);
  }, 2800);

  const kokoMask = koko.querySelector(".koko-mask");
  const kokoGrid = koko.querySelector(".koko-grid-overlay");
  const kokoContent = koko.querySelector(".koko-content");
  const progressBar = koko.querySelector(".koko-scroll-progress-bar");

  const measure = () => kokoContent.offsetHeight - window.innerHeight;
  let contentMove = measure();

  const fade = (from, to, progress) =>
    gsap.utils.clamp(0, 1, (progress - from) / (to - from));

  const trigger = ScrollTrigger.create({
    trigger: ".koko",
    start: "top top",
    end: () => `+=${window.innerHeight * 4}px`,
    pin: true,
    pinSpacing: true,
    scrub: 0.75,
    invalidateOnRefresh: true,
    onUpdate: ({ progress }) => {
      const { center, zoom } = cameraAt(progress);
      map.jumpTo({ center, zoom });

      gsap.set(progressBar, { "--progress": progress });
      gsap.set(kokoContent, { y: -progress * contentMove });

      // Vignette closes in as the camera settles on KOKO, then opens again.
      let maskScale = 2.5;
      if (progress > 0.4 && progress <= 0.5) maskScale = 2.5 - smooth((progress - 0.4) / 0.1) * 1.5;
      else if (progress > 0.5 && progress <= 0.86) maskScale = 1;
      else if (progress > 0.86) maskScale = 1 + smooth((progress - 0.86) / 0.14) * 1.5;
      gsap.set(kokoMask, { scale: maskScale });

      gsap.set(kokoGrid, {
        opacity: progress <= 0.5 ? fade(0.45, 0.5, progress) : 1 - fade(0.86, 0.94, progress),
      });

      // Royal Albert Hall reads early while the view is wide; KOKO stays lit.
      gsap.set(rahMarkerEl, {
        opacity: progress <= 0.6 ? fade(0.18, 0.26, progress) : 1 - fade(0.6, 0.72, progress),
      });
      gsap.set(kokoMarkerEl, { opacity: fade(0.3, 0.42, progress) });
    },
  });

  const onResize = () => {
    contentMove = measure();
    map.resize();
  };
  window.addEventListener("resize", onResize);

  return () => {
    window.clearTimeout(vectorTimer);
    window.clearTimeout(fallbackTimer);
    trigger.kill();
    window.removeEventListener("resize", onResize);
    map.off("error", onMapError);
    map.off("sourcedata", onSourceData);
    map.remove();
  };
}
