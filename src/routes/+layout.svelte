<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import '../app.css';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<form
	method="POST"
	action="/api/auth/logout"
	class="fixed right-4 bottom-20 z-50 md:top-4 md:bottom-auto"
>
	<button
		type="submit"
		class="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-gray-500 shadow-sm ring-1 ring-gray-200 hover:text-gray-900 hover:ring-gray-300"
	>
		Sign out
	</button>
</form>
