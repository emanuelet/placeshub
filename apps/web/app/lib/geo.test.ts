import type { Feature, Polygon } from "geojson";
import { describe, expect, it } from "vitest";
import { placesInShapes } from "./geo";

const square = (
	west: number,
	south: number,
	east: number,
	north: number,
): Feature<Polygon> => ({
	type: "Feature",
	properties: {},
	geometry: {
		type: "Polygon",
		coordinates: [
			[
				[west, south],
				[east, south],
				[east, north],
				[west, north],
				[west, south],
			],
		],
	},
});

describe("placesInShapes", () => {
	const places = [
		{ id: "in", lat: 1, lng: 1 },
		{ id: "out", lat: 5, lng: 5 },
		{ id: "no-coords", lat: null, lng: null },
		{ id: "second", lat: 6, lng: 6 },
	];

	it("returns ids inside the shape and skips places without coordinates", () => {
		expect(placesInShapes(places, [square(0, 0, 2, 2)])).toEqual(["in"]);
	});

	it("matches places inside any of several shapes", () => {
		expect(
			placesInShapes(places, [square(0, 0, 2, 2), square(5.5, 5.5, 7, 7)]),
		).toEqual(["in", "second"]);
	});

	it("returns nothing without shapes", () => {
		expect(placesInShapes(places, [])).toEqual([]);
	});
});
