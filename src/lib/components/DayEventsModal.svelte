<script lang="ts">
  import type { CalendarEvent } from '$lib/types';
  export let events: CalendarEvent[] = [];
  export let date: string = '';
  export let open: boolean;

  function close() {
    open = false;
  }
</script>

<style>
  .modal-bg {
    position: fixed;
    inset: 0;
    background-color: rgba(0,0,0,0.5);
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .modal-content {
    background: white;
    border-radius: 8px;
    padding: 1rem 1.5rem;
    width: 90%;
    max-width: 400px;
    max-height: 80%;
    overflow-y: auto;
  }

  .event {
    background-color: #cfe2ff;
    border-radius: 4px;
    padding: 4px 6px;
    margin-bottom: 4px;
    font-size: 0.9rem;
  }

  button.close {
    float: right;
    background: transparent;
    border: none;
    font-size: 1.2rem;
    cursor: pointer;
  }
</style>

{#if open}
  <div class="modal-bg" on:click={close}>
    <div class="modal-content" on:click|stopPropagation>
      <button class="close" on:click={close}>&times;</button>
      <h2>Events on {date}</h2>
      {#if events.length === 0}
        <p>No episodes airing.</p>
      {:else}
        {#each events as event}
          <div class="event">
            <strong>{event.showName}</strong> - {event.label} ({event.platform})
          </div>
        {/each}
      {/if}
    </div>
  </div>
{/if}
