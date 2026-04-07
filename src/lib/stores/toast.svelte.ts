interface Toast {
	id: string;
	message: string;
	type: 'success' | 'error';
}

let toasts = $state<Toast[]>([]);

function add(message: string, type: Toast['type'] = 'success') {
	const id = crypto.randomUUID();
	toasts = [...toasts, { id, message, type }];
	setTimeout(() => dismiss(id), 3000);
}

function dismiss(id: string) {
	toasts = toasts.filter((t) => t.id !== id);
}

export const toastStore = {
	get items() {
		return toasts;
	},
	add,
	dismiss
};
