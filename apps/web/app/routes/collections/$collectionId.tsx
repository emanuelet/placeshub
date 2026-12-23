import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRightLeft,
	Ellipsis,
	Pencil,
	Pentagon,
	Plus,
	Share2,
	Trash2,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AddPlaceForm } from "@/components/AddPlaceForm";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { MapKey } from "@/components/MapKey";
import { MovePlacesDialog } from "@/components/MovePlacesDialog";
import { PlaceDetails } from "@/components/PlaceDetails";
import { RowMenu } from "@/components/RowMenu";
import { SavedSearchControls } from "@/components/SavedSearchControls";
import { SnapshotDialog } from "@/components/SnapshotDialog";
import {
	useBulkRemovePlacesFromCollection,
	useCollection,
	useDeleteCollection,
	useRemovePlaceFromCollection,
	useUpdateCollection,
} from "@/hooks/useCollections";
import { useSavedPlaceSearch } from "@/hooks/useSavedPlaceSearch";
import { useAuth } from "@/lib/auth";
import { placesInShapes } from "@/lib/geo";
import { type MapPlace, toMapPlace, useMapManager } from "@/lib/mapContext";

export const Route = createFileRoute("/collections/$collectionId")({
	component: CollectionDetail,
});

function CollectionDetail() {
	const { collectionId } = Route.useParams();
	const navigate = useNavigate();
	const { user, loading: authLoading } = useAuth();
	const { data, isLoading, error } = useCollection(collectionId, !!user);
	const savedSearch = useSavedPlaceSearch(collectionId, !!user);
	const removePlace = useRemovePlaceFromCollection();
	const bulkRemove = useBulkRemovePlacesFromCollection();
	const updateCollection = useUpdateCollection();
	const deleteCollection = useDeleteCollection();
	const {
		setPlaces,
		setOnPlaceClick,
		setSelectedPlaceId,
		flyTo,
		startDraw,
		cancelDraw,
		setOnDrawingChange,
		clearDraw,
		setOnShapesChange,
	} = useMapManager();
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [checkedIds, setCheckedIds] = useState<string[]>([]);
	const [moveIds, setMoveIds] = useState<string[] | null>(null);
	const [snapshotPlaceIds, setSnapshotPlaceIds] = useState<string[] | null>(
		null,
	);
	const [showSnapshotDialog, setShowSnapshotDialog] = useState(false);
	const [drawing, setDrawing] = useState(false);
	const [drawnShapeCount, setDrawnShapeCount] = useState(0);
	const [showAddForm, setShowAddForm] = useState(false);
	const [editingTitle, setEditingTitle] = useState(false);
	const [title, setTitle] = useState("");
	const [actionError, setActionError] = useState("");
	const [confirm, setConfirm] = useState<{
		title: string;
		message: string;
		confirmLabel: string;
		run: () => Promise<void>;
	} | null>(null);
	const [actionsOpen, setActionsOpen] = useState(false);
	const actionsRef = useRef<HTMLDivElement>(null);
	const titleRef = useRef<HTMLInputElement>(null);

	const collection = data?.collection;
	const collectionPlaces = savedSearch.search.data?.places ?? [];
	const selected = collectionPlaces.find((place) => place.id === selectedId);
	const collectionPlacesRef = useRef(collectionPlaces);
	collectionPlacesRef.current = collectionPlaces;

	useEffect(() => {
		setOnDrawingChange(setDrawing);
		return () => {
			setOnDrawingChange(null);
			cancelDraw();
		};
	}, [setOnDrawingChange, cancelDraw]);

	useEffect(() => {
		setOnShapesChange((shapes) => {
			setDrawnShapeCount(shapes.length);
			if (shapes.length > 0) {
				setCheckedIds(placesInShapes(collectionPlacesRef.current, shapes));
			}
		});
		return () => {
			setOnShapesChange(null);
			clearDraw();
		};
	}, [setOnShapesChange, clearDraw]);

	useEffect(() => {
		const mapPlaces: MapPlace[] = (
			savedSearch.search.data?.places ?? []
		).flatMap((entry, index) => {
			const place = toMapPlace(entry);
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
	}, [
		savedSearch.search.data,
		setPlaces,
		setOnPlaceClick,
		setSelectedPlaceId,
		flyTo,
	]);

	useEffect(() => {
		setSelectedPlaceId(selectedId);
	}, [selectedId, setSelectedPlaceId]);

	useEffect(() => {
		if (
			savedSearch.search.data &&
			selectedId &&
			!savedSearch.search.data.places.some((place) => place.id === selectedId)
		) {
			setSelectedId(null);
		}
	}, [savedSearch.search.data, selectedId]);

	useEffect(() => {
		if (savedSearch.search.data) {
			const visibleIds = new Set(
				savedSearch.search.data.places.map((place) => place.id),
			);
			setCheckedIds((previous) => {
				const visible = previous.filter((id) => visibleIds.has(id));
				return visible.length === previous.length ? previous : visible;
			});
		}
	}, [savedSearch.search.data]);

	useEffect(() => () => setSelectedPlaceId(null), [setSelectedPlaceId]);

	useEffect(() => {
		if (editingTitle) titleRef.current?.focus();
	}, [editingTitle]);

	useEffect(() => {
		const dismiss = (event: PointerEvent) => {
			if (
				event.target instanceof Node &&
				!actionsRef.current?.contains(event.target)
			) {
				setActionsOpen(false);
			}
		};
		document.addEventListener("pointerdown", dismiss);
		return () => document.removeEventListener("pointerdown", dismiss);
	}, []);

	const handleActionsKeyDown = (
		event: React.KeyboardEvent<HTMLButtonElement>,
	) => {
		if (event.key === "Escape") {
			event.preventDefault();
			setActionsOpen(false);
			actionsRef.current?.querySelector("button")?.focus();
		}
	};

	if (authLoading) return <div>Loading...</div>;
	if (!user)
		return (
			<div className="text-center">
				Sign in to view this collection.{" "}
				<Link to="/auth/login" className="text-primary underline">
					Sign in
				</Link>
			</div>
		);
	if (isLoading) return <div>Loading...</div>;
	if (error)
		return (
			<div className="ui-alert-error">
				Couldn't load this collection: {error.message}
			</div>
		);
	if (!collection)
		return <div className="text-center">Collection not found</div>;

	const manual = !collection.syncedFromGoogle;
	const allChecked =
		collectionPlaces.length > 0 &&
		collectionPlaces.every((place) => checkedIds.includes(place.id));

	return (
		<div
			className={`grid min-h-0 lg:h-full ${selected ? "lg:w-[28rem] lg:grid-rows-2 xl:w-[46rem] xl:grid-cols-[minmax(0,25rem)_minmax(0,21rem)] xl:grid-rows-1" : "lg:w-[28rem]"}`}
		>
			<section className="ui-dock" aria-label="Collection places">
				<div className="space-y-3">
					{editingTitle && manual ? (
						<form
							className="space-y-2"
							onSubmit={async (event) => {
								event.preventDefault();
								if (!title.trim()) {
									setActionError("Enter a collection name.");
									return;
								}
								setActionError("");
								try {
									await updateCollection.mutateAsync({
										id: collectionId,
										title: title.trim(),
									});
									setEditingTitle(false);
								} catch (reason) {
									setActionError(
										reason instanceof Error
											? reason.message
											: "Couldn't rename collection",
									);
								}
							}}
						>
							<label htmlFor="edit-collection-title" className="ui-field-label">
								Collection title
							</label>
							<input
								ref={titleRef}
								id="edit-collection-title"
								className="ui-input"
								value={title}
								onChange={(event) => setTitle(event.target.value)}
							/>
							<div className="flex flex-wrap gap-2">
								<button
									type="submit"
									className="ui-button ui-button-primary"
									disabled={updateCollection.isPending}
								>
									Save title
								</button>
								<button
									type="button"
									className="ui-button ui-button-secondary"
									onClick={() => setEditingTitle(false)}
								>
									Cancel
								</button>
							</div>
						</form>
					) : (
						<div className="flex flex-wrap items-start gap-2">
							<div className="min-w-32 flex-1">
								<div className="flex items-start gap-2">
									<Link
										to="/collections"
										aria-label="Back to collections"
										className="ui-button ui-button-quiet -ml-2 shrink-0 px-2"
									>
										<ArrowLeft className="h-5 w-5" aria-hidden="true" />
									</Link>
									<h2 className="ui-page-title break-words pt-1 sm:pt-0.5">
										{collection.title}
									</h2>
								</div>
								{collection.description && (
									<p className="break-words text-sm text-muted-foreground">
										{collection.description}
									</p>
								)}
								{collection.syncedFromGoogle && (
									<p className="mt-1 text-xs text-muted-foreground">
										Synced from Google Maps. Remove places there; they update
										here on the next sync.
									</p>
								)}
							</div>
							{manual && (
								<div className="ml-auto flex shrink-0 items-center gap-1">
									<button
										type="button"
										className="ui-button ui-button-primary gap-1 px-3"
										onClick={() => setShowAddForm(true)}
									>
										<Plus className="h-4 w-4" aria-hidden="true" /> Add place
									</button>
									<div ref={actionsRef} className="relative">
										<button
											type="button"
											className="ui-button ui-button-secondary px-2"
											aria-label="Collection actions"
											aria-expanded={actionsOpen}
											aria-controls="collection-actions-menu"
											onClick={() => setActionsOpen((open) => !open)}
											onKeyDown={handleActionsKeyDown}
										>
											<Ellipsis className="h-5 w-5" aria-hidden="true" />
										</button>
										{actionsOpen && (
											<fieldset
												id="collection-actions-menu"
												className="ui-panel ui-pop-in absolute right-0 z-30 mt-1 min-w-44 overflow-hidden p-1"
											>
												<legend className="sr-only">
													Collection actions menu
												</legend>
												<button
													type="button"
													className="ui-button ui-button-quiet w-full justify-start gap-2"
													onKeyDown={handleActionsKeyDown}
													onClick={() => {
														setActionsOpen(false);
														setTitle(collection.title);
														setEditingTitle(true);
													}}
												>
													<Pencil className="h-4 w-4" aria-hidden="true" />{" "}
													Rename
												</button>
												<button
													type="button"
													className="ui-button ui-button-danger w-full justify-start gap-2"
													disabled={deleteCollection.isPending}
													onKeyDown={handleActionsKeyDown}
													onClick={() => {
														setActionsOpen(false);
														setConfirm({
															title: "Delete collection?",
															message: `Delete “${collection.title}”? This also invalidates its share links. Saved places remain available.`,
															confirmLabel: "Delete",
															run: async () => {
																setActionError("");
																try {
																	await deleteCollection.mutateAsync(
																		collectionId,
																	);
																	await navigate({ to: "/collections" });
																} catch (reason) {
																	setActionError(
																		reason instanceof Error
																			? reason.message
																			: "Couldn't delete collection",
																	);
																}
															},
														});
													}}
												>
													<Trash2 className="h-4 w-4" aria-hidden="true" />{" "}
													Delete collection
												</button>
											</fieldset>
										)}
									</div>
								</div>
							)}
						</div>
					)}
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => setShowSnapshotDialog(true)}
							className="ui-button ui-button-secondary gap-1"
						>
							<Share2 className="h-4 w-4" aria-hidden="true" />
							Share snapshot
						</button>
						<button
							type="button"
							aria-pressed={drawing}
							onClick={drawing ? cancelDraw : startDraw}
							className={`ui-button gap-1 ${drawing ? "ui-button-primary" : "ui-button-secondary"}`}
						>
							<Pentagon className="h-4 w-4" aria-hidden="true" />
							{drawing ? "Drawing… (click to cancel)" : "Select by area"}
						</button>
						{drawnShapeCount > 0 && (
							<button
								type="button"
								onClick={clearDraw}
								className="ui-button ui-button-secondary gap-1"
							>
								<X className="h-4 w-4" aria-hidden="true" />
								Clear area
							</button>
						)}
					</div>
				</div>

				<SavedSearchControls
					query={savedSearch.query}
					onQueryChange={savedSearch.setQuery}
					onLocationSelect={savedSearch.selectLocation}
					selectedLocation={savedSearch.selectedLocation}
					locations={savedSearch.locations}
					filters={savedSearch.filters}
					onFiltersChange={savedSearch.setFilters}
					options={savedSearch.search.data?.filters}
				/>
				{savedSearch.search.isLoading && (
					<p role="status" className="text-xs text-muted-foreground">
						Searching saved places...
					</p>
				)}
				{!savedSearch.search.isLoading && savedSearch.search.isFetching && (
					<p role="status" className="text-xs text-muted-foreground">
						Updating results...
					</p>
				)}
				{savedSearch.search.error && (
					<p role="alert" className="ui-alert-error">
						Couldn't search this collection: {savedSearch.search.error.message}
					</p>
				)}

				{showAddForm && manual && (
					<AddPlaceForm
						collectionId={collectionId}
						onAdded={(id) => {
							setSelectedId(id);
							setSelectedPlaceId(id);
							setShowAddForm(false);
						}}
						onCancel={() => setShowAddForm(false)}
					/>
				)}
				{moveIds && manual && (
					<MovePlacesDialog
						collectionId={collectionId}
						placeIds={moveIds}
						onCancel={() => setMoveIds(null)}
						onMoved={() => {
							setCheckedIds((ids) => ids.filter((id) => !moveIds.includes(id)));
							if (selectedId && moveIds.includes(selectedId)) {
								setSelectedId(null);
								setSelectedPlaceId(null);
							}
							setMoveIds(null);
						}}
					/>
				)}
				{(showSnapshotDialog || snapshotPlaceIds) && (
					<SnapshotDialog
						collectionId={collectionId}
						placeIds={snapshotPlaceIds ?? undefined}
						onClose={() => {
							setShowSnapshotDialog(false);
							setSnapshotPlaceIds(null);
						}}
					/>
				)}
				{(actionError || removePlace.error || bulkRemove.error) && (
					<p role="alert" className="ui-alert-error">
						{actionError ||
							removePlace.error?.message ||
							bulkRemove.error?.message}
					</p>
				)}
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h3 className="ui-section-title">
						Places ({collectionPlaces.length})
					</h3>
					{checkedIds.length > 0 && (
						<div className="flex flex-wrap gap-1">
							<button
								type="button"
								className="ui-button ui-button-secondary gap-1"
								onClick={() => setSnapshotPlaceIds([...checkedIds])}
							>
								<Share2 className="h-4 w-4" aria-hidden="true" /> Share selected
								({checkedIds.length})
							</button>
							{manual && (
								<>
									<button
										type="button"
										className="ui-button ui-button-secondary gap-1"
										onClick={() => setMoveIds([...checkedIds])}
									>
										<ArrowRightLeft className="h-4 w-4" aria-hidden="true" />{" "}
										Move selected ({checkedIds.length})
									</button>
									<button
										type="button"
										className="ui-button ui-button-danger gap-1"
										disabled={bulkRemove.isPending}
										onClick={() =>
											setConfirm({
												title: "Remove places?",
												message: `Remove ${checkedIds.length} places from “${collection.title}”? Saved places will remain available.`,
												confirmLabel: "Remove",
												run: async () => {
													setActionError("");
													try {
														for (
															let offset = 0;
															offset < checkedIds.length;
															offset += 100
														) {
															await bulkRemove.mutateAsync({
																collectionId,
																placeIds: checkedIds.slice(
																	offset,
																	offset + 100,
																),
															});
														}
														if (selectedId && checkedIds.includes(selectedId)) {
															setSelectedId(null);
															setSelectedPlaceId(null);
														}
														setCheckedIds([]);
													} catch (reason) {
														setActionError(
															reason instanceof Error
																? reason.message
																: "Couldn't remove places",
														);
													}
												},
											})
										}
									>
										<Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
										selected ({checkedIds.length})
									</button>
								</>
							)}
						</div>
					)}
				</div>
				{collectionPlaces.length > 0 && (
					<label className="-my-2 flex min-h-10 items-center gap-2 text-sm">
						<input
							type="checkbox"
							checked={allChecked}
							onChange={(event) =>
								setCheckedIds(
									event.target.checked
										? collectionPlaces.map((place) => place.id)
										: [],
								)
							}
						/>
						Select all
					</label>
				)}
				{collectionPlaces.length === 0 &&
					!savedSearch.search.isLoading &&
					!savedSearch.search.error && (
						<p className="ui-empty-state">
							{savedSearch.hasCriteria
								? "No places match your search or filters."
								: "No places in this collection."}
						</p>
					)}
				<div className="-mx-4 divide-y border-y sm:-mx-5">
					{collectionPlaces.map((cp, index) => (
						<div
							key={cp.id}
							data-selected={selectedId === cp.id}
							className="ui-list-item ui-key-row flex w-full min-w-0 items-start gap-3 px-4 py-2 sm:px-5"
						>
							<input
								type="checkbox"
								className="mt-2.5 shrink-0"
								aria-label={`Select ${cp.name}`}
								checked={checkedIds.includes(cp.id)}
								onChange={(event) =>
									setCheckedIds((previous) =>
										event.target.checked
											? [...previous, cp.id]
											: previous.filter((id) => id !== cp.id),
									)
								}
							/>
							<div className="min-w-0 flex-1">
								<button
									type="button"
									className="flex w-full items-start gap-3 rounded-control py-1.5 text-left"
									aria-pressed={selectedId === cp.id}
									onClick={() => {
										setSelectedId(cp.id);
										setSelectedPlaceId(cp.id);
										const mapPlace = toMapPlace(cp);
										if (mapPlace) flyTo(mapPlace.lat, mapPlace.lng);
									}}
								>
									<MapKey
										index={index}
										mapped={cp.lat !== null && cp.lng !== null}
									/>
									<span className="min-w-0 flex-1">
										<span className="ui-place-name">{cp.name}</span>
										{cp.address && (
											<span className="mt-0.5 block break-words text-xs text-muted-foreground">
												{cp.address}
											</span>
										)}
										{cp.notes && (
											<span className="mt-1.5 block break-words text-sm">
												{cp.notes}
											</span>
										)}
									</span>
								</button>
							</div>
							{manual && (
								<RowMenu
									label={`Actions for ${cp.name}`}
									items={[
										{
											label: "Move",
											icon: (
												<ArrowRightLeft
													className="h-4 w-4"
													aria-hidden="true"
												/>
											),
											onSelect: () => setMoveIds([cp.id]),
										},
										{
											label: "Remove",
											danger: true,
											disabled: removePlace.isPending,
											icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
											onSelect: () =>
												setConfirm({
													title: "Remove place?",
													message: `Remove “${cp.name}” from “${collection.title}”? The saved place will remain available.`,
													confirmLabel: "Remove",
													run: async () => {
														setActionError("");
														try {
															await removePlace.mutateAsync({
																collectionId,
																placeId: cp.id,
															});
															setCheckedIds((ids) =>
																ids.filter((id) => id !== cp.id),
															);
															if (selectedId === cp.id) {
																setSelectedId(null);
																setSelectedPlaceId(null);
															}
														} catch (reason) {
															setActionError(
																reason instanceof Error
																	? reason.message
																	: "Couldn't remove place",
															);
														}
													},
												}),
										},
									]}
								/>
							)}
						</div>
					))}
				</div>
			</section>
			{confirm && (
				<ConfirmDialog
					title={confirm.title}
					message={confirm.message}
					confirmLabel={confirm.confirmLabel}
					onCancel={() => setConfirm(null)}
					onConfirm={() => {
						const { run } = confirm;
						setConfirm(null);
						void run();
					}}
				/>
			)}
			{selected && (
				<PlaceDetails
					place={selected}
					importedNotes={selected.notes}
					importedNotesLabel={manual ? "Collection note" : "Google list note"}
					personalNotes={selected.personalNotes}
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
