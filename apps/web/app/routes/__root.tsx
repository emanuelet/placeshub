import { Logo } from "@repo/ui/logo";
import { QueryClientProvider } from "@tanstack/react-query";
import {
	createRootRoute,
	Link,
	Navigate,
	Outlet,
	useLocation,
	useNavigate,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import {
	Layers3,
	LayoutDashboard,
	LogIn,
	LogOut,
	Menu,
	Monitor,
	Moon,
	Settings2,
	Sun,
	X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocalStorage, useMediaQuery } from "usehooks-ts";
import { AuthProvider, useAuth } from "@/lib/auth";
import { MapProvider, useMapManager } from "@/lib/mapContext";
import { queryClient } from "@/lib/query";

function ThemeToggle() {
	const [isDark, setIsDark] = useLocalStorage("theme", "system");
	const [palette] = useLocalStorage("palette", "blue");
	const systemPrefersDark = useMediaQuery("(prefers-color-scheme: dark)");

	const isDarkMode =
		isDark === "dark" || (isDark === "system" && systemPrefersDark);

	useEffect(() => {
		const root = document.getElementById("root");
		if (!root) return;
		root.classList.toggle("dark", isDarkMode);
		root.dataset.palette = ["teal", "purple"].includes(palette)
			? palette
			: "blue";
	}, [isDarkMode, palette]);

	const toggle = () => {
		setIsDark((prev) => {
			if (prev === "system") return systemPrefersDark ? "light" : "dark";
			return prev === "dark" ? "light" : "dark";
		});
	};

	const Icon = isDark === "system" ? Monitor : isDarkMode ? Moon : Sun;

	return (
		<button
			type="button"
			onClick={toggle}
			className="ui-nav-link min-w-11 justify-center px-2 md:min-w-9"
			aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
		>
			<Icon className="h-4 w-4" />
		</button>
	);
}

function AuthNav({ onNavigate }: { onNavigate?: () => void }) {
	const { user, signOut, loading } = useAuth();
	const navigate = useNavigate();

	const handleSignOut = async () => {
		await signOut();
		navigate({ to: "/" });
		onNavigate?.();
	};

	if (loading) return null;

	return (
		<>
			{user ? (
				<button
					type="button"
					onClick={handleSignOut}
					className="ui-nav-link w-full md:w-auto"
				>
					<LogOut className="h-4 w-4" aria-hidden="true" />
					Sign out
				</button>
			) : (
				<Link
					to="/auth/login"
					onClick={onNavigate}
					className="ui-nav-link w-full md:w-auto"
				>
					<LogIn className="h-4 w-4" aria-hidden="true" />
					Sign in
				</Link>
			)}
		</>
	);
}

function MapLayout() {
	const { containerRef, mapLoaded } = useMapManager();
	const location = useLocation();
	const { user, loading } = useAuth();
	const [sidebarSide] = useLocalStorage<"left" | "right">(
		"sidebar-side",
		"right",
	);

	const publicPage =
		location.pathname === "/" ||
		location.pathname === "/privacy" ||
		location.pathname.startsWith("/auth/") ||
		location.pathname.startsWith("/share/");

	const showMap =
		location.pathname === "/dashboard" ||
		location.pathname.startsWith("/collections/") ||
		location.pathname === "/collections" ||
		location.pathname.startsWith("/share/");

	if (!publicPage && loading) return null;
	if (!publicPage && !user) return <Navigate to="/" replace />;

	return (
		<div
			className={
				showMap
					? `flex flex-col lg:grid lg:h-[calc(100dvh-3.5rem)] lg:min-h-[32rem] lg:grid-rows-[minmax(0,1fr)] ${
							sidebarSide === "left"
								? "lg:grid-cols-[auto_minmax(0,1fr)]"
								: "lg:grid-cols-[minmax(0,1fr)_auto]"
						}`
					: ""
			}
		>
			<div
				id="map-panel"
				className={`relative h-[38vh] min-h-72 overflow-hidden sm:h-[48vh] lg:h-full ${showMap ? (sidebarSide === "left" ? "lg:order-2" : "lg:order-1") : "hidden"}`}
			>
				<div ref={containerRef} className="h-full min-h-72 w-full" />
				{!mapLoaded && showMap && (
					<div className="absolute inset-0 flex items-center justify-center bg-muted">
						<div
							className="ui-contours text-primary opacity-20"
							aria-hidden="true"
						/>
						<p className="relative rounded-control bg-surface px-3 py-1.5 text-sm font-medium">
							Loading map...
						</p>
					</div>
				)}
			</div>
			<div
				className={
					showMap
						? `min-w-0 lg:min-h-0 ${sidebarSide === "left" ? "lg:order-1 lg:border-r" : "lg:order-2 lg:border-l"}`
						: location.pathname === "/"
							? ""
							: "mx-auto w-full max-w-5xl px-3 py-6 sm:px-5 sm:py-8"
				}
			>
				<Outlet />
			</div>
		</div>
	);
}

function RootLayout() {
	const [mobileNavOpen, setMobileNavOpen] = useState(false);
	const { pathname } = useLocation();
	const { user, loading } = useAuth();
	const showAppNavigation = !loading && !!user;

	return (
		<>
			<div className="min-h-screen bg-canvas font-sans">
				<nav
					aria-label="Main navigation"
					className="bg-sign text-sign-foreground"
				>
					<div className="flex h-14 items-center gap-2 px-3 sm:px-5">
						<Link
							to="/"
							aria-label="PlacesHub home"
							onClick={() => setMobileNavOpen(false)}
							className="mr-4 flex shrink-0 text-xl"
						>
							<Logo />
						</Link>
						{showAppNavigation && (
							<div className="hidden items-center gap-1 md:flex">
								<Link to="/dashboard" className="ui-nav-link">
									<LayoutDashboard className="h-4 w-4" aria-hidden="true" />{" "}
									Dashboard
								</Link>
								<Link to="/collections" className="ui-nav-link">
									<Layers3 className="h-4 w-4" aria-hidden="true" /> Collections
								</Link>
							</div>
						)}
						<div className="ml-auto flex items-center gap-1">
							{showAppNavigation && (
								<Link
									to="/settings"
									search={{ tab: "google-sync" }}
									activeOptions={{ includeSearch: false }}
									className="ui-nav-link max-md:hidden"
								>
									<Settings2 className="h-4 w-4" aria-hidden="true" /> Settings
								</Link>
							)}
							<ThemeToggle />
							<div className={showAppNavigation ? "hidden md:block" : ""}>
								<AuthNav />
							</div>
							{showAppNavigation && (
								<button
									type="button"
									className="ui-nav-link min-w-11 justify-center px-2 md:hidden"
									aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
									aria-expanded={mobileNavOpen}
									aria-controls="mobile-navigation"
									onClick={() => setMobileNavOpen((open) => !open)}
								>
									{mobileNavOpen ? (
										<X className="h-5 w-5" aria-hidden="true" />
									) : (
										<Menu className="h-5 w-5" aria-hidden="true" />
									)}
								</button>
							)}
						</div>
					</div>
					{showAppNavigation && (
						<div
							id="mobile-navigation"
							data-open={mobileNavOpen}
							inert={!mobileNavOpen}
							className="ui-collapse md:hidden"
						>
							<div>
								<div className="grid gap-1 border-t border-white/15 px-3 py-2">
									<Link
										to="/dashboard"
										onClick={() => setMobileNavOpen(false)}
										aria-current={
											pathname === "/dashboard" ? "page" : undefined
										}
										className="ui-nav-link"
									>
										<LayoutDashboard className="h-4 w-4" aria-hidden="true" />{" "}
										Dashboard
									</Link>
									<Link
										to="/collections"
										onClick={() => setMobileNavOpen(false)}
										aria-current={
											pathname.startsWith("/collections") ? "page" : undefined
										}
										className="ui-nav-link"
									>
										<Layers3 className="h-4 w-4" aria-hidden="true" />{" "}
										Collections
									</Link>
									<Link
										to="/settings"
										search={{ tab: "google-sync" }}
										onClick={() => setMobileNavOpen(false)}
										aria-current={pathname === "/settings" ? "page" : undefined}
										className="ui-nav-link"
									>
										<Settings2 className="h-4 w-4" aria-hidden="true" />{" "}
										Settings
									</Link>
									<div className="border-t border-white/15 pt-1">
										<AuthNav onNavigate={() => setMobileNavOpen(false)} />
									</div>
								</div>
							</div>
						</div>
					)}
				</nav>
				<main className="relative w-full">
					<MapProvider>
						<MapLayout />
					</MapProvider>
				</main>
			</div>
			{import.meta.env.DEV && <TanStackRouterDevtools />}
		</>
	);
}

export const Route = createRootRoute({
	component: () => (
		<QueryClientProvider client={queryClient}>
			<AuthProvider>
				<RootLayout />
			</AuthProvider>
		</QueryClientProvider>
	),
});
