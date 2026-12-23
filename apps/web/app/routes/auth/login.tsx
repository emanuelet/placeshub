import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { useState } from "react";
import { GoogleIcon } from "@/components/GoogleIcon";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/auth/login")({
	component: Login,
});

function Login() {
	const { signIn, signInWithGoogle, googleAuthEnabled } = useAuth();
	const navigate = useNavigate();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");
		setLoading(true);
		try {
			await signIn(email, password);
			navigate({ to: "/dashboard" });
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to sign in");
		} finally {
			setLoading(false);
		}
	};

	const handleGoogleSignIn = async () => {
		setError("");
		setLoading(true);
		try {
			await signInWithGoogle();
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to sign in with Google",
			);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="flex min-h-[calc(100dvh-8rem)] items-center justify-center">
			<div className="ui-contours text-primary opacity-15" aria-hidden="true" />
			<div className="ui-panel relative w-full max-w-md p-6 sm:p-8">
				<h1 className="ui-page-title mb-2">Sign in to PlacesHub</h1>
				<p className="mb-6 text-sm text-muted-foreground">
					Pick up where you left off.
				</p>

				{error && <div className="ui-alert-error mb-4">{error}</div>}

				{googleAuthEnabled && (
					<>
						<button
							type="button"
							onClick={handleGoogleSignIn}
							disabled={loading}
							className="ui-button ui-button-primary min-h-11 w-full justify-center"
						>
							<GoogleIcon className="h-4 w-4" />
							Continue with Google
						</button>
						<div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground">
							<span className="h-px flex-1 bg-border" />
							or use email
							<span className="h-px flex-1 bg-border" />
						</div>
					</>
				)}

				<form onSubmit={handleSubmit} className="space-y-4">
					<div>
						<label htmlFor="email" className="ui-field-label">
							Email
						</label>
						<input
							id="email"
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							className="ui-input"
							required
						/>
					</div>
					<div>
						<label htmlFor="password" className="ui-field-label">
							Password
						</label>
						<input
							id="password"
							type="password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							className="ui-input"
							required
						/>
					</div>
					<button
						type="submit"
						disabled={loading}
						className="ui-button ui-button-secondary w-full justify-center"
					>
						<LogIn className="h-4 w-4" aria-hidden="true" />
						{loading ? "Signing in..." : "Sign in"}
					</button>
				</form>

				<p className="mt-4 text-sm text-muted-foreground">
					Don&apos;t have an account?{" "}
					<Link
						to="/auth/signup"
						className="font-semibold text-primary hover:underline"
					>
						Sign up
					</Link>
				</p>
			</div>
		</div>
	);
}
