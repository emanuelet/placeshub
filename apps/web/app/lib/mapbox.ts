import mapboxgl from "mapbox-gl";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

const GREEN_LANDUSE = [
	"park",
	"grass",
	"wood",
	"scrub",
	"cemetery",
	"pitch",
	"agriculture",
];

/** Tint the neutral Mapbox base to the app's palette. */
function tintBasemap(map: mapboxgl.Map, isDarkMode: boolean) {
	const colors = isDarkMode
		? { land: "#17241f", water: "#0c2c38", green: "#1c3329" }
		: { land: "#f0f3ec", water: "#b9d6e2", green: "#d3e4cc" };
	if (map.getLayer("land")) {
		map.setPaintProperty("land", "background-color", colors.land);
	}
	if (map.getLayer("water")) {
		map.setPaintProperty("water", "fill-color", colors.water);
	}
	if (map.getLayer("national-park")) {
		map.setPaintProperty("national-park", "fill-color", colors.green);
	}
	if (map.getLayer("landuse")) {
		map.setPaintProperty("landuse", "fill-color", [
			"match",
			["get", "class"],
			GREEN_LANDUSE,
			colors.green,
			colors.land,
		]);
	}
}

export function createMapboxMap(
	container: HTMLDivElement,
	isDarkMode: boolean,
) {
	const map = new mapboxgl.Map({
		container,
		style: isDarkMode
			? "mapbox://styles/mapbox/dark-v11"
			: "mapbox://styles/mapbox/light-v11",
		center: [153.0251, -27.4698],
		zoom: 12,
	});
	map.on("style.load", () => tintBasemap(map, isDarkMode));
	map.addControl(new mapboxgl.NavigationControl(), "top-right");
	map.addControl(
		new mapboxgl.GeolocateControl({
			positionOptions: { enableHighAccuracy: true },
			trackUserLocation: true,
			showUserHeading: true,
		}),
	);
	return map;
}
