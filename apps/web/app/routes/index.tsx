import { buttonClass } from "@repo/ui/button";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowRight, Download, LogIn } from "lucide-react";
import { MapKey } from "@/components/MapKey";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({ component: Landing });

const features = [
	{
		title: "Sync from Google Maps",
		body: "The Chrome and Firefox extension pulls your saved lists into PlacesHub every hour, so your bookmarks stay current without exporting anything.",
	},
	{
		title: "Curate collections",
		body: "Group places into collections, see them on one map, and keep notes that Google Maps lists cannot hold.",
	},
	{
		title: "Share a map or KML",
		body: "Publish a collection as a public map link, or download a KML file to open in any mapping tool.",
	},
];

/** Example collection drawn in the hero; pins are placed in % of the map area. */
const examplePlaces = [
	{ name: "Corner table ramen", note: "Go before six", x: 14, y: 18 },
	{ name: "The good bookshop", note: "Travel is upstairs", x: 70, y: 9 },
	{ name: "Lookout, west side", note: "Bring a jacket", x: 86, y: 30 },
	{ name: "Bar with no sign", note: "Green door", x: 45, y: 32 },
];

function ExampleMap() {
	return (
		<div
			role="img"
			aria-label="Example collection: four numbered places on a map, with a matching list of notes"
			className="relative h-[30rem]"
		>
			{examplePlaces.map((place, index) => (
				<span
					key={place.name}
					className={`placeshub-marker absolute cursor-auto ${index === 1 ? "placeshub-marker-selected" : ""}`}
					style={{ left: `${place.x}%`, top: `${place.y}%` }}
				>
					{index + 1}
				</span>
			))}
			<div className="absolute inset-x-0 bottom-0 overflow-hidden rounded-panel bg-surface text-foreground shadow-panel sm:left-auto sm:w-80">
				<p className="px-4 pb-2 pt-3 font-display text-lg font-bold">
					Friday nights
				</p>
				<ul className="divide-y border-t">
					{examplePlaces.map((place, index) => (
						<li
							key={place.name}
							data-selected={index === 1}
							className="ui-key-row flex items-center gap-3 px-4 py-2"
						>
							<MapKey index={index} mapped />
							<span className="min-w-0">
								<span className="ui-place-name leading-tight">
									{place.name}
								</span>
								<span className="block text-xs text-muted-foreground">
									{place.note}
								</span>
							</span>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}

function Screenshot({
	src,
	alt,
	width,
	height,
	caption,
}: {
	src: string;
	alt: string;
	width: number;
	height: number;
	caption: string;
}) {
	return (
		<figure>
			<img
				src={src}
				alt={alt}
				width={width}
				height={height}
				loading="lazy"
				className="h-auto w-full rounded-panel border"
			/>
			<figcaption className="mt-3 text-sm text-muted-foreground">
				{caption}
			</figcaption>
		</figure>
	);
}

function Landing() {
	const { user, loading } = useAuth();

	if (loading) return null;
	if (user) return <Navigate to="/dashboard" replace />;

	return (
		<>
			<section className="relative overflow-hidden bg-sign text-sign-foreground">
				<div
					className="ui-contours text-sign-muted opacity-30"
					aria-hidden="true"
				/>
				<div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
					<div className="space-y-6">
						<h1 className="max-w-xl text-balance font-display text-5xl font-bold leading-[1.02] tracking-[-0.03em] sm:text-7xl">
							Your curated places, on one shareable map.
						</h1>
						<p className="max-w-lg text-lg text-sign-muted">
							PlacesHub turns the places you save in Google Maps into organised
							collections you can browse, annotate and share.
						</p>
						<div className="flex flex-wrap items-center gap-3">
							<Link
								to="/auth/signup"
								className={buttonClass(
									"accent",
									"min-h-12 px-6 text-base sm:min-h-12",
								)}
							>
								Get started
								<ArrowRight className="h-4 w-4" aria-hidden="true" />
							</Link>
							<Link
								to="/auth/login"
								className="ui-nav-link min-h-12 px-5 text-base text-sign-foreground md:min-h-12"
							>
								<LogIn className="h-4 w-4" aria-hidden="true" />
								Sign in
							</Link>
						</div>
					</div>
					<ExampleMap />
				</div>
			</section>

			<div className="mx-auto max-w-6xl space-y-20 px-4 py-14 sm:px-6 sm:py-20">
				<section
					aria-label="Features"
					className="grid gap-8 sm:grid-cols-3 sm:gap-10"
				>
					{features.map(({ title, body }) => (
						<div key={title} className="space-y-2">
							<h2 className="font-display text-2xl font-bold leading-tight">
								{title}
							</h2>
							<p className="text-muted-foreground">{body}</p>
						</div>
					))}
				</section>

				<section aria-labelledby="app-preview-heading" className="space-y-8">
					<div className="max-w-xl space-y-2">
						<h2 id="app-preview-heading" className="ui-page-title">
							Explore your places on a map
						</h2>
						<p className="text-muted-foreground">
							Search saved places, curate collections, and import maps you
							already made.
						</p>
					</div>
					<Screenshot
						src="/screenshots/dashboard.webp"
						alt="PlacesHub dashboard with saved places and map pins side by side"
						width={1440}
						height={900}
						caption="Each number in the list is the same number on the map."
					/>
					<Screenshot
						src="/screenshots/my-maps-import.webp"
						alt="PlacesHub import dialog for a Google My Maps KML or KMZ file"
						width={1440}
						height={900}
						caption="Bring Google My Maps point pins into an editable collection."
					/>
				</section>

				<section aria-labelledby="extension-heading" className="space-y-8">
					<div className="max-w-xl space-y-2">
						<h2 id="extension-heading" className="ui-page-title">
							See the browser extension in action
						</h2>
						<p className="text-muted-foreground">
							Connect PlacesHub, choose your Google Maps lists, and sync them
							from Chrome or Firefox.
						</p>
					</div>
					<div className="grid items-start gap-6 md:grid-cols-[500fr_760fr]">
						<Screenshot
							src="/screenshots/extension-popup.png"
							alt="PlacesHub extension popup with selected Google Maps lists and example sync results"
							width={500}
							height={455}
							caption="Select lists and see sync results (example data)."
						/>
						<Screenshot
							src="/screenshots/extension-settings.png"
							alt="PlacesHub extension settings with fields for the site address and extension key"
							width={760}
							height={430}
							caption="Connect securely with a revocable extension key."
						/>
					</div>
					<div className="flex flex-wrap items-center gap-3">
						<a
							href="https://addons.mozilla.org/en-US/firefox/addon/placeshub-google-maps-sync/"
							target="_blank"
							rel="noopener noreferrer"
							className={buttonClass("accent", "min-h-11 px-6")}
						>
							<Download className="h-4 w-4" aria-hidden="true" />
							Get the Firefox add-on
						</a>
						<a
							href="https://github.com/emanuelet/placeshub/blob/main/docs/list-sync.md"
							className={buttonClass("secondary", "min-h-11 px-6")}
						>
							Chrome install instructions
						</a>
					</div>
				</section>

				<footer className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-t pt-6 text-sm text-muted-foreground">
					<p>
						Your Google Maps data stays yours: sync is one-way and keys can be
						revoked at any time.
					</p>
					<Link
						to="/privacy"
						className="font-semibold text-primary hover:underline"
					>
						Extension privacy
					</Link>
				</footer>
			</div>
		</>
	);
}
