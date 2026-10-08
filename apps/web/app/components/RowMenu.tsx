import { Ellipsis } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

export type RowMenuItem = {
	label: string;
	icon?: ReactNode;
	danger?: boolean;
	disabled?: boolean;
	onSelect: () => void;
};

export function RowMenu({
	label,
	items,
}: {
	label: string;
	items: RowMenuItem[];
}) {
	const [open, setOpen] = useState(false);
	const [style, setStyle] = useState<React.CSSProperties>({});
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		const dismiss = (event: PointerEvent) => {
			if (event.target instanceof Node && !ref.current?.contains(event.target))
				setOpen(false);
		};
		const close = () => setOpen(false);
		document.addEventListener("pointerdown", dismiss);
		window.addEventListener("resize", close);
		window.addEventListener("scroll", close, true);
		return () => {
			document.removeEventListener("pointerdown", dismiss);
			window.removeEventListener("resize", close);
			window.removeEventListener("scroll", close, true);
		};
	}, [open]);

	const onKeyDown = (event: React.KeyboardEvent) => {
		if (event.key === "Escape") {
			event.preventDefault();
			setOpen(false);
			ref.current?.querySelector("button")?.focus();
		}
	};

	return (
		<div ref={ref} className="relative shrink-0">
			<button
				type="button"
				className="ui-button ui-button-quiet min-w-11 justify-center px-2"
				aria-label={label}
				aria-expanded={open}
				onClick={(event) => {
					// Fixed position escapes the list's scroll container; flip up near the bottom.
					const rect = event.currentTarget.getBoundingClientRect();
					const right = window.innerWidth - rect.right;
					setStyle(
						window.innerHeight - rect.bottom < items.length * 48 + 24
							? { right, bottom: window.innerHeight - rect.top + 4 }
							: { right, top: rect.bottom + 4 },
					);
					setOpen((value) => !value);
				}}
				onKeyDown={onKeyDown}
			>
				<Ellipsis className="h-5 w-5" aria-hidden="true" />
			</button>
			{open && (
				<fieldset
					style={style}
					className="ui-panel ui-pop-in fixed z-50 min-w-40 overflow-hidden p-1"
				>
					<legend className="sr-only">{label}</legend>
					{items.map((item) => (
						<button
							key={item.label}
							type="button"
							disabled={item.disabled}
							className={`ui-button w-full gap-2 ${item.danger ? "ui-button-danger" : "ui-button-quiet"}`}
							onKeyDown={onKeyDown}
							onClick={() => {
								setOpen(false);
								item.onSelect();
							}}
						>
							{item.icon}
							{item.label}
						</button>
					))}
				</fieldset>
			)}
		</div>
	);
}
