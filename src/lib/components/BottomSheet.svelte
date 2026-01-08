<script lang="ts">
  const { open, title, onClose, children } = $props<{
    open: boolean;
    title?: string;
    onClose: () => void;
    children: any;
  }>();

  function handleKeydown(e: KeyboardEvent) {
    if (!open) return;
    if (e.key === 'Escape') onClose();
  }

  $effect(() => {
  if (!open) return;
  const prev = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  return () => {
    document.body.style.overflow = prev;
  };
});

</script>

<svelte:window on:keydown={handleKeydown} />

{#if open}
  <div class="fixed inset-0 z-50">
    <!-- backdrop -->
    <button
      type="button"
      class="absolute inset-0 bg-black/40"
      aria-label="Close dialog"
      onclick={onClose}
    ></button>

    <!-- sheet -->
    <div class="absolute inset-x-0 bottom-0">
      <div class="mx-auto max-w-2xl">
        <div
          class="rounded-t-2xl bg-white shadow-lg border border-gray-200"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? 'Details'}
        >
          <!-- grab handle -->
          <div class="flex justify-center pt-2">
            <div class="h-1.5 w-10 rounded-full bg-gray-300"></div>
          </div>

          <!-- header -->
          <div class="flex items-center justify-between px-4 pt-3 pb-2">
            <div class="min-w-0">
              {#if title}
                <h2 class="truncate text-base font-semibold">{title}</h2>
              {/if}
            </div>
            <button
              type="button"
              class="ml-3 rounded p-2 text-gray-600 hover:bg-gray-100"
              aria-label="Close"
              onclick={onClose}
            >
              ✕
            </button>
          </div>

          <!-- content -->
          <div class="px-4 pb-6 max-h-[70vh] overflow-auto">
            {@render children()}
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}
