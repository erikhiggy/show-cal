<script lang="ts">
	type Tab = 'schedule' | 'calendar' | 'shows' | 'search';

	interface BottomNavProps {
		tab: Tab;
		onTabChange: (tab: Tab) => void;
	}

	const { tab, onTabChange }: BottomNavProps = $props();

	const tabs: { id: Tab; label: string }[] = [
		{ id: 'schedule', label: 'Schedule' },
		{ id: 'calendar', label: 'Calendar' },
		{ id: 'shows', label: 'Shows' },
		{ id: 'search', label: 'Search' }
	];
</script>

<nav
	aria-label="Main navigation"
	class="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white md:hidden"
>
	<div role="tablist" class="flex h-16">
		{#each tabs as t (t.id)}
			<button
				type="button"
				role="tab"
				id="tab-{t.id}"
				aria-selected={tab === t.id}
				aria-controls="tabpanel-{t.id}"
				class="flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors {tab ===
				t.id
					? 'text-primary-500'
					: 'text-gray-400 hover:text-gray-600'}"
				onclick={() => onTabChange(t.id)}
			>
				{#if t.id === 'schedule'}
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
							d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
						/>
					</svg>
				{:else if t.id === 'calendar'}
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
							d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
						/>
					</svg>
				{:else if t.id === 'shows'}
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
							d="M6 20.25h12m-7.5-3v3m3-3v3m-10.125-3h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125Z"
						/>
					</svg>
				{:else}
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
				{/if}
				{t.label}
			</button>
		{/each}
	</div>
</nav>
