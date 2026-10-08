import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import type { Feature, Polygon } from "geojson";

/** Ids of places whose coordinates fall inside any of the polygons. */
export function placesInShapes(
	places: { id: string; lat: number | null; lng: number | null }[],
	shapes: Feature<Polygon>[],
): string[] {
	return places.flatMap((place) => {
		if (place.lat === null || place.lng === null) return [];
		const point: [number, number] = [place.lng, place.lat];
		return shapes.some((shape) => booleanPointInPolygon(point, shape))
			? [place.id]
			: [];
	});
}
