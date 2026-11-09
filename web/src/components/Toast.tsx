import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type ToastType = 'success' | 'error';
interface ToastItem {
	id: number;
	message: string;
	type: ToastType;
}

const DISMISS_MS = 3000;
const ToastContext = createContext<(message: string, type?: ToastType) => void>(() => {});

/** `const toast = useToast(); toast('Saved'); toast('Failed', 'error')` */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
	const [items, setItems] = useState<ToastItem[]>([]);
	const nextId = useRef(0);
	const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

	const dismiss = useCallback((id: number) => {
		clearTimeout(timers.current.get(id));
		timers.current.delete(id);
		setItems((list) => list.filter((t) => t.id !== id));
	}, []);

	const add = useCallback(
		(message: string, type: ToastType = 'success') => {
			const id = nextId.current++;
			setItems((list) => [...list, { id, message, type }]);
			timers.current.set(id, setTimeout(() => dismiss(id), DISMISS_MS));
		},
		[dismiss]
	);

	useEffect(() => {
		const pending = timers.current;
		return () => pending.forEach(clearTimeout);
	}, []);

	return (
		<ToastContext.Provider value={add}>
			{children}
			{/* role=status: screen readers announce new toasts politely. */}
			<div
				role="status"
				aria-live="polite"
				className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2 md:bottom-6"
			>
				{items.map((t) => (
					<div
						key={t.id}
						className={`pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-white shadow-lg ${
							t.type === 'success' ? 'bg-gray-900' : 'bg-red-600'
						}`}
					>
						<span>{t.message}</span>
						<button
							type="button"
							aria-label="Dismiss"
							className="ml-1 rounded-full px-1 opacity-70 hover:opacity-100"
							onClick={() => dismiss(t.id)}
						>
							×
						</button>
					</div>
				))}
			</div>
		</ToastContext.Provider>
	);
}
