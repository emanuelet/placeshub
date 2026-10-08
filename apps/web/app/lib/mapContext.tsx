import MapboxDraw from "@mapbox/mapbox-gl-draw";
import type { Feature, Polygon } from "geojson";
import mapboxgl from "mapbox-gl";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import { useLocalStorage, useMediaQuery } from "usehooks-ts";
import "mapbox-gl/dist/mapbox-gl.css";
import "@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css";
import { createMapboxMap } from "./mapbox";

export interface MapPlace {
	id: string;
	name: string;
	lat: number;
	lng: number;
	address?: string;
	rating?: number;
	notes?: string;
}

interface MapManagerValue {
	containerRef: React.RefObject<HTMLDivElement | null>;
	mapLoaded: boolean;
	setPlaces: (places: MapPlace[]) => void;
	setOnPlaceClick: (handler: ((place: MapPlace) => void) | null) => void;
	setSelectedPlaceId: (id: string | null) => void;
	setOnMapClick: (handler: ((lat: number, lng: number) => void) | null) => void;
	flyTo: (lat: number, lng: number, zoom?: number) => void;
	startDraw: () => void;
	cancelDraw: () => void;
	setOnDrawingChange: (handler: ((drawing: boolean) => void) | null) => void;
	clearDraw: () => void;
	setOnShapesChange: (
		handler: ((shapes: Feature<Polygon>[]) => void) | null,
	) => void;
}

const MapManagerContext = createContext<MapManagerValue | null>(null);

export function useMapManager() {
	const ctx = useContext(MapManagerContext);
	if (!ctx) throw new Error("useMapManager must be used within MapProvider");
	return ctx;
}

/** Returns null for places the map cannot position. */
export function toMapPlace(
	place: {
		id: string;
		name: string;
		lat: number | null;
		lng: number | null;
		address: string | null;
		rating: number | null;
	},
	notes?: string | null,
): MapPlace | null {
	if (place.lat === null || place.lng === null) return null;

	return {
		id: place.id,
		name: place.name,
		lat: place.lat,
		lng: place.lng,
		address: place.address ?? undefined,
		rating: place.rating ?? undefined,
		notes: notes ?? undefined,
	};
}

let mapInstance: mapboxgl.Map | null = null;
const markers: mapboxgl.Marker[] = [];
let onPlaceClickHandler: ((place: MapPlace) => void) | null = null;
let onMapClickListener: ((e: mapboxgl.MapMouseEvent) => void) | null = null;
let currentPlaces: MapPlace[] = [];
let selectedPlaceId: string | null = null;
let draw: MapboxDraw | null = null;
let onDrawingChangeHandler: ((drawing: boolean) => void) | null = null;
let onShapesChangeHandler: ((shapes: Feature<Polygon>[]) => void) | null = null;

// mapbox-gl-draw 1.x ships class names for mapbox-gl < 2; align with v3.
const drawClasses = MapboxDraw.constants.classes as Record<string, string>;
drawClasses.CONTROL_BASE = "mapboxgl-ctrl";
drawClasses.CONTROL_PREFIX = "mapboxgl-ctrl-";
drawClasses.CONTROL_GROUP = "mapboxgl-ctrl-group";

function emitShapes() {
	const shapes = (draw?.getAll().features ?? []).filter(
		(feature): feature is Feature<Polygon> =>
			feature.geometry.type === "Polygon",
	);
	onShapesChangeHandler?.(shapes);
}

export function buildPopupContent(place: MapPlace) {
	const container = document.createElement("div");
	container.style.padding = "4px";
	container.style.minWidth = "150px";

	const title = document.createElement("strong");
	title.style.fontSize = "14px";
	title.textContent = place.name;
	container.appendChild(title);

	if (place.address) {
		const address = document.createElement("p");
		address.style.cssText =
			"font-size: 12px; color: var(--color-muted-foreground); margin: 4px 0;";
		address.textContent = place.address;
		container.appendChild(address);
	}

	if (place.rating) {
		const rating = document.createElement("p");
		rating.style.cssText = "font-size: 12px; margin: 4px 0;";
		rating.textContent = `Rating: ${place.rating} / 5`;
		container.appendChild(rating);
	}

	if (place.notes) {
		const notes = document.createElement("p");
		notes.style.cssText = "font-size: 12px; margin: 4px 0; font-style: italic;";
		notes.textContent = place.notes;
		container.appendChild(notes);
	}

	return container;
}

function renderMarkers() {
	if (!mapInstance) return;
	for (const m of markers) {
		m.remove();
	}
	markers.length = 0;

	currentPlaces.forEach((place) => {
		const el = document.createElement("button");
		el.type = "button";
		el.setAttribute("aria-label", `Show ${place.name} on map`);
		el.className =
			"flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-surface bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary-hover";
		el.innerHTML =
			'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>';

		el.addEventListener("click", () => onPlaceClickHandler?.(place));

		const marker = new mapboxgl.Marker({ element: el })
			.setLngLat([place.lng, place.lat])
			.setPopup(
				new mapboxgl.Popup({
					offset: 25,
					className: "placeshub-popup",
				}).setDOMContent(buildPopupContent(place)),
			);

		if (mapInstance) {
			marker.addTo(mapInstance);
		}
		markers.push(marker);
	});
	updateMarkerSelection();
}

function updateMarkerSelection() {
	markers.forEach((marker, index) => {
		const selected = currentPlaces[index]?.id === selectedPlaceId;
		const element = marker.getElement();
		element.classList.toggle("placeshub-marker-selected", selected);
		element.setAttribute("aria-pressed", String(selected));
	});
}

export function MapProvider({ children }: { children: ReactNode }) {
	const containerRef = useRef<HTMLDivElement>(null);
	const [mapLoaded, setMapLoaded] = useState(false);
	const [theme] = useLocalStorage("theme", "system");
	const systemPrefersDark = useMediaQuery("(prefers-color-scheme: dark)");
	const isDarkMode =
		theme === "dark" || (theme === "system" && systemPrefersDark);

	useEffect(() => {
		const container = containerRef.current;
		if (!container || mapInstance) return;

		mapInstance = createMapboxMap(container, isDarkMode);
		draw = new MapboxDraw({
			displayControlsDefault: false,
			defaultMode: "simple_select",
		});
		mapInstance.addControl(draw as unknown as mapboxgl.IControl);
		for (const event of ["draw.create", "draw.update", "draw.delete"]) {
			mapInstance.on(event as "click", emitShapes);
		}
		mapInstance.on("draw.modechange" as "click", (event) => {
			const { mode } = event as unknown as { mode: string };
			onDrawingChangeHandler?.(mode === "draw_polygon");
		});
		mapInstance.on("load", () => {
			setMapLoaded(true);
			renderMarkers();
		});

		const resizeObserver = new ResizeObserver(() => mapInstance?.resize());
		resizeObserver.observe(container);

		return () => {
			resizeObserver.disconnect();
			if (mapInstance) {
				mapInstance.remove();
				mapInstance = null;
				draw = null;
				markers.length = 0;
				onMapClickListener = null;
				onPlaceClickHandler = null;
				selectedPlaceId = null;
				setMapLoaded(false);
			}
		};
	}, [isDarkMode]);

	const setPlaces = useCallback((places: MapPlace[]) => {
		currentPlaces = places;
		renderMarkers();
	}, []);

	const setOnPlaceClick = useCallback(
		(handler: ((place: MapPlace) => void) | null) => {
			onPlaceClickHandler = handler;
		},
		[],
	);

	const setSelectedPlaceId = useCallback((id: string | null) => {
		selectedPlaceId = id;
		updateMarkerSelection();
	}, []);

	const setOnMapClick = useCallback(
		(handler: ((lat: number, lng: number) => void) | null) => {
			if (!mapInstance) return;
			if (onMapClickListener) {
				mapInstance.off("click", onMapClickListener);
				onMapClickListener = null;
			}
			if (handler) {
				onMapClickListener = (e) => handler(e.lngLat.lat, e.lngLat.lng);
				mapInstance.on("click", onMapClickListener);
			}
		},
		[],
	);

	const flyTo = useCallback((lat: number, lng: number, zoom?: number) => {
		if (!mapInstance) return;
		mapInstance.flyTo({
			center: [lng, lat],
			zoom: zoom ?? 15,
			essential: true,
		});
	}, []);

	const startDraw = useCallback(() => {
		draw?.changeMode("draw_polygon");
	}, []);

	const cancelDraw = useCallback(() => {
		draw?.changeMode("simple_select");
	}, []);

	const setOnDrawingChange = useCallback(
		(handler: ((drawing: boolean) => void) | null) => {
			onDrawingChangeHandler = handler;
		},
		[],
	);

	const clearDraw = useCallback(() => {
		draw?.deleteAll();
		emitShapes();
	}, []);

	const setOnShapesChange = useCallback(
		(handler: ((shapes: Feature<Polygon>[]) => void) | null) => {
			onShapesChangeHandler = handler;
		},
		[],
	);

	return (
		<MapManagerContext.Provider
			value={{
				containerRef,
				mapLoaded,
				setPlaces,
				setOnPlaceClick,
				setSelectedPlaceId,
				setOnMapClick,
				flyTo,
				startDraw,
				cancelDraw,
				setOnDrawingChange,
				clearDraw,
				setOnShapesChange,
			}}
		>
			{children}
		</MapManagerContext.Provider>
	);
}
