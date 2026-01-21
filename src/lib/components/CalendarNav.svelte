<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { CaretLeftOutline, CaretRightOutline } from 'flowbite-svelte-icons';

	interface CalendarNavProps {
		onNextMonth: () => void;
		onPrevMonth: () => void;
		onGoToToday: () => void;
		monthAndYear: string;
	}

	const { onNextMonth, onPrevMonth, onGoToToday, monthAndYear }: CalendarNavProps = $props();
</script>

<div class="ml-auto flex items-center gap-3">
	<Button size="xs" color="light" outline onclick={onGoToToday}>Today</Button>
	<CaretLeftOutline size="lg" onclick={onPrevMonth} />
	<CaretRightOutline size="lg" onclick={onNextMonth} />
	<h1>{monthAndYear}</h1>
</div>
