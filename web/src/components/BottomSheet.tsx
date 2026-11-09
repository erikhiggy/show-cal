import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
	open: boolean;
	title: string;
	onClose: () => void;
	children: ReactNode;
}

export function BottomSheet({ open, title, onClose, children }: Props) {
	const closeRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		if (!open) return;
		const previouslyFocused = document.activeElement as HTMLElement | null;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		closeRef.current?.focus();

		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
		window.addEventListener('keydown', onKey);
		return () => {
			window.removeEventListener('keydown', onKey);
			document.body.style.overflow = previousOverflow;
			previouslyFocused?.focus();
		};
	}, [open, onClose]);

	if (!open) return null;

	return (
		<div className="fixed inset-0 z-30 flex items-end justify-center md:items-center">
			<button
				type="button"
				aria-label="Close"
				tabIndex={-1}
				className="absolute inset-0 bg-black/40"
				onClick={onClose}
			/>
			<div
				role="dialog"
				aria-modal="true"
				aria-label={title}
				className="relative flex max-h-[80vh] w-full flex-col rounded-t-2xl bg-white shadow-xl md:max-w-md md:rounded-2xl"
			>
				<div className="flex justify-center pt-2">
					<span className="h-1 w-10 rounded-full bg-gray-300 md:hidden" />
				</div>
				<div className="flex items-center justify-between px-4 pb-3 pt-2">
					<h2 className="text-base font-semibold text-gray-900">{title}</h2>
					<button
						ref={closeRef}
						type="button"
						aria-label="Close"
						className="-mr-1 rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
						onClick={onClose}
					>
						<svg
							className="h-5 w-5"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.75"
							aria-hidden="true"
						>
							<path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
						</svg>
					</button>
				</div>
				<div className="overflow-y-auto px-4 pb-6">{children}</div>
			</div>
		</div>
	);
}
