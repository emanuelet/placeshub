import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
	synced,
	bulkRemove,
	removeOne,
	movePlaces,
	rename,
	deleteCollection,
	shapesHandler,
	drawingHandler,
	cancelDraw,
	startDraw,
} = vi.hoisted(() => ({
	synced: { current: true },
	shapesHandler: { current: null as ((shapes: unknown[]) => void) | null },
	startDraw: vi.fn(),
	cancelDraw: vi.fn(),
	drawingHandler: { current: null as ((drawing: boolean) => void) | null },
	bulkRemove: vi.fn(),
	removeOne: vi.fn(),
	movePlaces: vi.fn(),
	rename: vi.fn(),
	deleteCollection: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
	createFileRoute: () => (options: { component: unknown }) => ({
		...options,
		useParams: () => ({ collectionId: "collection-1" }),
	}),
	useNavigate: () => vi.fn(),
	Link: ({
		children,
		to,
		...props
	}: {
		children: React.ReactNode;
		to: string;
	}) => (
		<a href={to} {...props}>
			{children}
		</a>
	),
}));

vi.mock("@/hooks/useCollections", () => ({
	useCollections: () => ({
		data: {
			collections: [
				{
					id: "collection-1",
					title: "Want to go",
					syncedFromGoogle: synced.current,
				},
				{ id: "collection-2", title: "Weekend", syncedFromGoogle: false },
				{ id: "collection-3", title: "Google list", syncedFromGoogle: true },
			],
		},
		isLoading: false,
		error: null,
	}),
	useCollection: () => ({
		data: {
			collection: {
				id: "collection-1",
				title: "Want to go",
				syncedFromGoogle: synced.current,
			},
			places: [
				{
					place: {
						id: "place-1",
						name: "Cafe",
						lat: 1,
						lng: 2,
						address: null,
						rating: null,
						phone: null,
						website: null,
					},
					notes: null,
				},
			],
		},
		isLoading: false,
		error: null,
	}),
	useRemovePlaceFromCollection: () => ({
		mutateAsync: removeOne,
		isPending: false,
		error: null,
	}),
	useBulkRemovePlacesFromCollection: () => ({
		mutateAsync: bulkRemove,
		isPending: false,
	}),
	useMovePlacesToCollection: () => ({
		mutateAsync: movePlaces,
		isPending: false,
	}),
	useUpdateCollection: () => ({ mutateAsync: rename, isPending: false }),
	useDeleteCollection: () => ({
		mutateAsync: deleteCollection,
		isPending: false,
	}),
}));

vi.mock("@/hooks/usePlaces", () => ({
	useSearchPlaces: () => ({
		data: { places: [] },
		isLoading: false,
		error: null,
	}),
	useSavePlace: () => ({ mutateAsync: vi.fn(), isPending: false }),
	toSavePlaceInput: vi.fn(),
}));

vi.mock("@/hooks/useSavedPlaceSearch", () => ({
	useSavedPlaceSearch: () => ({
		query: "",
		setQuery: vi.fn(),
		selectedLocation: null,
		selectLocation: vi.fn(),
		locations: [],
		filters: { sortBy: "name", sortDir: "asc" },
		setFilters: vi.fn(),
		search: {
			data: {
				places: [
					{
						id: "place-1",
						name: "Cafe",
						lat: 1,
						lng: 2,
						address: null,
						notes: null,
						savedPlaceId: null,
						personalNotes: null,
					},
				],
				filters: { cities: [], countries: [], categories: [], tags: [] },
			},
			isLoading: false,
			error: null,
		},
	}),
}));

vi.mock("@/hooks/useShares", () => ({
	useCreateShare: () => ({
		mutateAsync: vi.fn(),
		isPending: false,
		isError: false,
	}),
}));

vi.mock("@/lib/auth", () => ({
	useAuth: () => ({ user: { id: "user-1" }, loading: false }),
}));

vi.mock("@/lib/mapContext", () => ({
	toMapPlace: (place: object) => place,
	useMapManager: () => ({
		setPlaces: vi.fn(),
		setOnPlaceClick: vi.fn(),
		startDraw,
		clearDraw: vi.fn(),
		cancelDraw,
		setOnDrawingChange: (handler: ((drawing: boolean) => void) | null) => {
			drawingHandler.current = handler;
		},
		setOnShapesChange: (handler: ((shapes: unknown[]) => void) | null) => {
			shapesHandler.current = handler;
		},
		setSelectedPlaceId: vi.fn(),
		flyTo: vi.fn(),
	}),
}));

import { Route } from "./$collectionId";

describe("collection interactions", () => {
	beforeEach(() => {
		synced.current = true;
		removeOne.mockReset().mockResolvedValue({});
		bulkRemove.mockReset().mockResolvedValue({ removedCount: 1 });
		movePlaces.mockReset().mockResolvedValue({ movedCount: 1, addedCount: 1 });
		rename.mockReset().mockResolvedValue({ collection: { title: "Changed" } });
		deleteCollection.mockReset().mockResolvedValue({ success: true });
	});

	it("directs removals to Google on synced collections and labels sharing as a snapshot", () => {
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);

		expect(screen.getByText(/remove places there/i)).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Remove" }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Move" }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Add place" }),
		).not.toBeInTheDocument();
		fireEvent.click(screen.getByRole("checkbox", { name: "Select Cafe" }));
		expect(
			screen.getByRole("button", { name: "Share selected (1)" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: /Move selected/ }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: /Remove selected/ }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Rename" }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Delete collection" }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Collection actions" }),
		).not.toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Share snapshot" }),
		).toBeInTheDocument();
	});

	it("keeps manual removal available in a PlacesHub collection", () => {
		synced.current = false;
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);

		fireEvent.click(screen.getByRole("button", { name: "Actions for Cafe" }));
		expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Move" })).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Add place" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Rename" }),
		).not.toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Collection actions" }));
		expect(screen.getByRole("button", { name: "Rename" })).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Delete collection" }),
		).toBeInTheDocument();
		fireEvent.keyDown(screen.getByRole("button", { name: "Rename" }), {
			key: "Escape",
		});
		expect(
			screen.queryByRole("button", { name: "Rename" }),
		).not.toBeInTheDocument();
	});

	it("opens a preselected add-place dialog for manual collections", () => {
		synced.current = false;
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);
		fireEvent.click(screen.getByRole("button", { name: "Add place" }));
		expect(
			screen.getByRole("dialog", { name: "Add a place" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("combobox", { name: "Collection (optional)" }),
		).not.toBeInTheDocument();
	});

	it("renames and confirms deletion of manual collections", async () => {
		synced.current = false;
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);
		fireEvent.click(screen.getByRole("button", { name: "Collection actions" }));
		fireEvent.click(screen.getByRole("button", { name: "Rename" }));
		fireEvent.change(
			screen.getByRole("textbox", { name: "Collection title" }),
			{
				target: { value: "Changed" },
			},
		);
		fireEvent.click(screen.getByRole("button", { name: "Save title" }));
		await waitFor(() =>
			expect(rename).toHaveBeenCalledWith({
				id: "collection-1",
				title: "Changed",
			}),
		);
		fireEvent.click(screen.getByRole("button", { name: "Collection actions" }));
		fireEvent.click(screen.getByRole("button", { name: "Delete collection" }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Delete",
			}),
		);
		await waitFor(() =>
			expect(deleteCollection).toHaveBeenCalledWith("collection-1"),
		);
	});

	it("selects the places inside a drawn area and shares only those", () => {
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);
		fireEvent.click(screen.getByRole("button", { name: "Select by area" }));
		expect(startDraw).toHaveBeenCalled();

		act(() => drawingHandler.current?.(true));
		const active = screen.getByRole("button", { name: /Drawing/ });
		expect(active).toHaveAttribute("aria-pressed", "true");
		fireEvent.click(active);
		expect(cancelDraw).toHaveBeenCalled();
		act(() => drawingHandler.current?.(false));
		expect(
			screen.getByRole("button", { name: "Select by area" }),
		).toHaveAttribute("aria-pressed", "false");

		const box = (west: number, east: number) => ({
			type: "Feature",
			properties: {},
			geometry: {
				type: "Polygon",
				coordinates: [
					[
						[west, 0],
						[east, 0],
						[east, 3],
						[west, 3],
						[west, 0],
					],
				],
			},
		});
		act(() => shapesHandler.current?.([box(10, 11)]));
		expect(
			screen.queryByRole("button", { name: /Share selected/ }),
		).not.toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Clear area" }),
		).toBeInTheDocument();

		act(() => shapesHandler.current?.([box(1, 3)]));
		expect(screen.getByRole("checkbox", { name: "Select Cafe" })).toBeChecked();
		fireEvent.click(screen.getByRole("button", { name: "Share selected (1)" }));
		expect(screen.getByText(/view 1 selected place\./)).toBeInTheDocument();
	});

	it("removes selected memberships in bulk from manual collections only", async () => {
		synced.current = false;
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);
		fireEvent.click(screen.getByRole("checkbox", { name: "Select Cafe" }));
		fireEvent.click(
			screen.getByRole("button", { name: "Remove selected (1)" }),
		);
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Remove",
			}),
		);
		await waitFor(() =>
			expect(bulkRemove).toHaveBeenCalledWith({
				collectionId: "collection-1",
				placeIds: ["place-1"],
			}),
		);
	});

	it("confirms before removing a single place", async () => {
		synced.current = false;
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);
		fireEvent.click(screen.getByRole("button", { name: "Actions for Cafe" }));
		fireEvent.click(screen.getByRole("button", { name: "Remove" }));
		fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
		expect(removeOne).not.toHaveBeenCalled();
		fireEvent.click(screen.getByRole("button", { name: "Actions for Cafe" }));
		fireEvent.click(screen.getByRole("button", { name: "Remove" }));
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Remove",
			}),
		);
		await waitFor(() =>
			expect(removeOne).toHaveBeenCalledWith({
				collectionId: "collection-1",
				placeId: "place-1",
			}),
		);
	});

	it("moves one place to another manual collection", async () => {
		synced.current = false;
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);
		fireEvent.click(screen.getByRole("button", { name: "Actions for Cafe" }));
		fireEvent.click(screen.getByRole("button", { name: "Move" }));
		expect(
			screen.getByRole("dialog", { name: "Move place" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("option", { name: "Google list" }),
		).not.toBeInTheDocument();
		fireEvent.change(
			screen.getByRole("combobox", { name: "Destination collection" }),
			{
				target: { value: "collection-2" },
			},
		);
		fireEvent.click(screen.getByRole("button", { name: "Move place" }));
		await waitFor(() =>
			expect(movePlaces).toHaveBeenCalledWith({
				collectionId: "collection-1",
				targetCollectionId: "collection-2",
				placeIds: ["place-1"],
			}),
		);
	});

	it("moves selected places together and keeps the picker open when the move fails", async () => {
		synced.current = false;
		movePlaces.mockRejectedValue(new Error("Destination unavailable"));
		const Detail = (Route as unknown as { component: React.ComponentType })
			.component;
		render(<Detail />);
		fireEvent.click(screen.getByRole("checkbox", { name: "Select Cafe" }));
		fireEvent.click(screen.getByRole("button", { name: "Move selected (1)" }));
		fireEvent.change(
			screen.getByRole("combobox", { name: "Destination collection" }),
			{
				target: { value: "collection-2" },
			},
		);
		fireEvent.click(screen.getByRole("button", { name: "Move place" }));
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Destination unavailable",
		);
		expect(
			screen.getByRole("dialog", { name: "Move place" }),
		).toBeInTheDocument();
		expect(screen.getByRole("checkbox", { name: "Select Cafe" })).toBeChecked();
	});
});
