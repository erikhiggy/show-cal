<script lang="ts">
	import type { Snippet } from 'svelte';

	interface BottomSheetProps {
		open: boolean;
		title: string;
		onClose: () => void;
		children: Snippet;
	}

	const { open, title, onClose, children }: BottomSheetProps = $props();

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) onClose();
	}

	$effect(() => {
		if (!open) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = previous;
		};
	});
</script>

<svelte:window on:keydown={handleKeydown} />

{#if open}
	<div class="fixed inset-0 z-30 flex items-end justify-center md:items-center">
		<button type="button" aria-label="Close" class="absolute inset-0 bg-black/40" onclick={onClose}
		></button>

		<div
			role="dialog"
			aria-modal="true"
			aria-label={title}
			class="relative flex max-h-[80vh] w-full flex-col rounded-t-2xl bg-white shadow-xl md:max-w-md md:rounded-2xl"
		>
			<div class="flex justify-center pt-2">
				<span class="h-1 w-10 rounded-full bg-gray-300 md:hidden"></span>
			</div>

			<div class="flex items-center justify-between px-4 pb-3 pt-2">
				<h2 class="text-base font-semibold text-gray-900">{title}</h2>
				<button
					type="button"
					aria-label="Close"
					class="-mr-1 rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
					onclick={onClose}
				>
					<svg
						class="h-5 w-5"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.75"
						aria-hidden="true"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
					</svg>
				</button>
			</div>

			<div class="overflow-y-auto px-4 pb-6">
				{@render children()}
			</div>
		</div>
	</div>
{/if}
