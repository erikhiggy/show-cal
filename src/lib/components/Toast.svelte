<script lang="ts">
	import { fly } from 'svelte/transition';
	import { toastStore } from '$lib/stores/toast.svelte';
</script>

<div class="pointer-events-none fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2">
	{#each toastStore.items as toast (toast.id)}
		<div
			in:fly={{ y: 12, duration: 200 }}
			out:fly={{ y: 12, duration: 150 }}
			class="pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium shadow-lg {toast.type ===
			'success'
				? 'bg-gray-900 text-white'
				: 'bg-red-600 text-white'}"
		>
			{#if toast.type === 'success'}
				<svg
					class="h-4 w-4 shrink-0 text-green-400"
					viewBox="0 0 20 20"
					fill="currentColor"
					aria-hidden="true"
				>
					<path
						fill-rule="evenodd"
						d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
						clip-rule="evenodd"
					/>
				</svg>
			{:else}
				<svg class="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
					<path
						fill-rule="evenodd"
						d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
						clip-rule="evenodd"
					/>
				</svg>
			{/if}
			<span>{toast.message}</span>
			<button
				type="button"
				class="ml-1 rounded-full p-0.5 opacity-70 hover:opacity-100"
				aria-label="Dismiss"
				onclick={() => toastStore.dismiss(toast.id)}
			>
				<svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
					<path
						d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"
					/>
				</svg>
			</button>
		</div>
	{/each}
</div>
