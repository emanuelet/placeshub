import { useEffect, useId, useRef } from "react";

export function ConfirmDialog({
	title,
	message,
	confirmLabel,
	danger = true,
	onConfirm,
	onCancel,
}: {
	title: string;
	message: string;
	confirmLabel: string;
	danger?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}) {
	const headingId = useId();
	const dialogRef = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		if (!dialog.open && typeof dialog.showModal === "function")
			dialog.showModal();
		else dialog.setAttribute("open", "");
		return () => {
			if (dialog.open && typeof dialog.close === "function") dialog.close();
		};
	}, []);
	const cancelRef = useRef<HTMLButtonElement>(null);
	useEffect(() => cancelRef.current?.focus(), []);
	return (
		<dialog
			ref={dialogRef}
			aria-labelledby={headingId}
			className="ui-panel fixed inset-0 m-auto w-[min(26rem,calc(100vw-2rem))] p-5 text-foreground backdrop:bg-black/60"
			onCancel={(event) => {
				event.preventDefault();
				onCancel();
			}}
		>
			<div className="space-y-4">
				<div>
					<h2 id={headingId} className="ui-section-title">
						{title}
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">{message}</p>
				</div>
				<div className="flex flex-wrap justify-end gap-2">
					<button
						ref={cancelRef}
						type="button"
						className="ui-button ui-button-secondary"
						onClick={onCancel}
					>
						Cancel
					</button>
					<button
						type="button"
						className={`ui-button ${danger ? "ui-button-danger border border-danger" : "ui-button-primary"}`}
						onClick={onConfirm}
					>
						{confirmLabel}
					</button>
				</div>
			</div>
		</dialog>
	);
}
