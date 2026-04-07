<script lang="ts">
	import type { SubscribedShow } from '$lib/types';
	import ShowsView from './ShowsView.svelte';

	interface SidebarProps {
		shows: SubscribedShow[];
		onSearchClick: () => void;
	}

	const { shows, onSearchClick }: SidebarProps = $props();
</script>

<aside class="hidden w-72 shrink-0 flex-col border-r border-gray-200 bg-white md:flex">
	<!-- Header -->
	<div class="flex h-14 items-center justify-between border-b border-gray-200 px-4">
		<span class="text-base font-bold tracking-tight text-primary-500">show-cal</span>
		<button
			type="button"
			class="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
			aria-label="Search shows"
			onclick={onSearchClick}
		>
			<svg
				class="h-5 w-5"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.75"
				aria-hidden="true"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
				/>
			</svg>
		</button>
	</div>

	<!-- Shows list -->
	<div class="flex-1 overflow-y-auto">
		<ShowsView {shows} />
	</div>
</aside>
