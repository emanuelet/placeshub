/** The number a place shares with its map pin; dashed when it has no coordinates. */
export function MapKey({ index, mapped }: { index: number; mapped: boolean }) {
	return (
		<span
			className={`ui-key ${mapped ? "" : "ui-key-unmapped"}`}
			title={mapped ? undefined : "Not on the map: no coordinates"}
			aria-hidden="true"
		>
			{index + 1}
		</span>
	);
}
