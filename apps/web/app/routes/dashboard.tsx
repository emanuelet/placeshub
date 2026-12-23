import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { AddPlaceForm } from "@/components/AddPlaceForm";
import { MapKey } from "@/components/MapKey";
import { PlaceDetails } from "@/components/PlaceDetails";
import { SavedSearchControls } from "@/components/SavedSearchControls";
import { useCollections } from "@/hooks/useCollections";
import { useSavedPlaceSearch } from "@/hooks/useSavedPlaceSearch";
import { useAuth } from "@/lib/auth";
import { type MapPlace, toMapPlace, useMapManager } from "@/lib/mapContext";

export const Route = createFileRoute("/dashboard")({ component: Dashboard });

function Dashboard() {
	const { user, loading: authLoading } = useAuth();
	const savedSearch = useSavedPlaceSearch(undefined, !!user);
	const { data, isLoading, error } = savedSearch.search;
	const { data: collectionsData } = useCollections(!!user);
	const { setPlaces, setOnPlaceClick, setSelectedPlaceId, flyTo } =
		useMapManager();
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [showAddForm, setShowAddForm] = useState(false);
	const savedPlaces = data?.places ?? [];
	const selected = savedPlaces.find((sp) => sp.id === selectedId);

	useEffect(() => {
		const mapPlaces: MapPlace[] = (data?.places ?? []).flatMap((sp, index) => {
			const place = toMapPlace(sp, sp.notes);
			return place ? [{ ...place, label: String(index + 1) }] : [];
		});
		setPlaces(mapPlaces);
		setOnPlaceClick((place) => {
			setSelectedId(place.id);
			setSelectedPlaceId(place.id);
			flyTo(place.lat, place.lng);
		});
		return () => {
			setOnPlaceClick(null);
		};
	}, [data, setPlaces, setOnPlaceClick, setSelectedPlaceId, flyTo]);

	useEffect(() => {
		setSelectedPlaceId(selectedId);
	}, [selectedId, setSelectedPlaceId]);

	useEffect(() => {
		if (
			data &&
			selectedId &&
			!data.places.some((place) => place.id === selectedId)
		) {
			setSelectedId(null);
		}
	}, [data, selectedId]);

	useEffect(() => () => setSelectedPlaceId(null), [setSelectedPlaceId]);

	if (authLoading) return <div>Loading...</div>;
	if (!user) {
		return (
			<div className="text-center">
				<h1 className="mb-2 text-2xl font-bold">Sign in to view your places</h1>
				<Link
					to="/auth/login"
					className="font-semibold text-primary hover:underline"
				>
					Sign in
				</Link>
			</div>
		);
	}
	return (
		<div
			className={`grid min-h-0 lg:h-full ${selected ? "lg:w-[28rem] lg:grid-rows-2 xl:w-[46rem] xl:grid-cols-[minmax(0,25rem)_minmax(0,21rem)] xl:grid-rows-1" : "lg:w-[28rem]"}`}
		>
			<section className="ui-dock" aria-label="Saved places">
				<div className="flex items-center justify-between gap-2">
					<h2 className="ui-page-title">Saved Places ({savedPlaces.length})</h2>
					<button
						type="button"
						onClick={() => setShowAddForm(true)}
						className="ui-button ui-button-primary shrink-0 gap-1 px-3"
					>
						<Plus className="h-4 w-4" aria-hidden="true" /> Add place
					</button>
				</div>
				<SavedSearchControls
					query={savedSearch.query}
					onQueryChange={savedSearch.setQuery}
					onLocationSelect={savedSearch.selectLocation}
					selectedLocation={savedSearch.selectedLocation}
					locations={savedSearch.locations}
					filters={savedSearch.filters}
					onFiltersChange={savedSearch.setFilters}
					options={data?.filters}
					collections={collectionsData?.collections ?? []}
				/>
				{isLoading && (
					<p role="status" className="text-xs text-muted-foreground">
						Searching saved places...
					</p>
				)}
				{!isLoading && savedSearch.search.isFetching && (
					<p role="status" className="text-xs text-muted-foreground">
						Updating results...
					</p>
				)}
				{error && (
					<p role="alert" className="ui-alert-error">
						Couldn't search saved places: {error.message}
					</p>
				)}
				{showAddForm && (
					<AddPlaceForm
						onAdded={(placeId) => {
							setSelectedId(placeId);
							setSelectedPlaceId(placeId);
							setShowAddForm(false);
						}}
						onCancel={() => setShowAddForm(false)}
					/>
				)}
				{savedPlaces.length === 0 && !showAddForm && !isLoading && !error && (
					<p className="ui-empty-state">
						{savedSearch.hasCriteria
							? "No saved places match your search or filters."
							: "No places saved yet."}
					</p>
				)}
				<div className="-mx-4 divide-y border-y sm:-mx-5">
					{savedPlaces.map((sp, index) => (
						<button
							key={sp.id}
							type="button"
							aria-pressed={selectedId === sp.id}
							data-selected={selectedId === sp.id}
							onClick={() => {
								setSelectedId(sp.id);
								setSelectedPlaceId(sp.id);
								const place = toMapPlace(sp, sp.notes);
								if (place) flyTo(place.lat, place.lng);
							}}
							className="ui-place-item ui-key-row flex w-full items-start gap-3 px-4 py-3 text-left sm:px-5"
						>
							<MapKey
								index={index}
								mapped={sp.lat !== null && sp.lng !== null}
							/>
							<span className="min-w-0 flex-1">
								<span className="flex items-baseline justify-between gap-3">
									<span className="ui-place-name min-w-0">{sp.name}</span>
									{sp.rating != null && (
										<span className="shrink-0 text-xs font-medium tabular-nums">
											★ {sp.rating}
										</span>
									)}
								</span>
								{sp.address && (
									<span className="mt-0.5 block break-words text-xs text-muted-foreground">
										{sp.address}
									</span>
								)}
								{sp.notes && (
									<span className="mt-1.5 block break-words text-sm">
										{sp.notes}
									</span>
								)}
								{sp.collections?.length ? (
									<span className="mt-2 flex flex-wrap gap-1">
										{sp.collections.map((collection) => (
											<span
												key={collection.id}
												className="ui-badge min-w-0 break-words"
											>
												Collection: {collection.title}
											</span>
										))}
									</span>
								) : (
									<span className="mt-2 block text-xs text-muted-foreground">
										Not in a collection.
									</span>
								)}
							</span>
						</button>
					))}
				</div>
			</section>
			{selected && (
				<PlaceDetails
					place={selected}
					personalNotes={selected.personalNotes}
					collections={(selected.collections ?? []).map((collection) => ({
						...collection,
						syncedFromGoogle: collectionsData?.collections.find(
							(item) => item.id === collection.id,
						)?.syncedFromGoogle,
					}))}
					savedPlaceId={selected.savedPlaceId}
					onClose={() => {
						setSelectedId(null);
						setSelectedPlaceId(null);
					}}
				/>
			)}
		</div>
	);
}
