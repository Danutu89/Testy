<script lang="ts">
  let { screenshots = [] }: { screenshots: string[] } = $props()
  let selectedIndex = $state<number | null>(null)
</script>

{#if screenshots.length > 0}
  <div class="gallery">
    {#each screenshots as screenshot, i}
      <button class="thumb" onclick={() => selectedIndex = i}>
        <img src="data:image/png;base64,{screenshot}" alt="Screenshot {i + 1}" />
      </button>
    {/each}
  </div>

  {#if selectedIndex !== null}
    <div class="lightbox" onclick={() => selectedIndex = null} onkeydown={(e) => e.key === 'Escape' && (selectedIndex = null)} role="dialog" tabindex="-1">
      <div class="lightbox-content" onclick={(e) => e.stopPropagation()}>
        <img src="data:image/png;base64,{screenshots[selectedIndex]}" alt="Screenshot {selectedIndex + 1}" />
        <div class="lightbox-nav">
          {#if selectedIndex > 0}
            <button class="nav-btn" onclick={() => selectedIndex = (selectedIndex ?? 1) - 1}>Previous</button>
          {/if}
          <span class="nav-count">{(selectedIndex ?? 0) + 1} of {screenshots.length}</span>
          {#if (selectedIndex ?? 0) < screenshots.length - 1}
            <button class="nav-btn" onclick={() => selectedIndex = (selectedIndex ?? 0) + 1}>Next</button>
          {/if}
        </div>
      </div>
    </div>
  {/if}
{/if}

<style>
  .gallery {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .thumb {
    background: none;
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
    padding: 0;
    cursor: pointer;
    overflow: hidden;
    transition: transform 0.15s ease, border-color 0.15s;
    flex-shrink: 0;
  }

  .thumb:hover {
    transform: scale(1.03);
    border-color: rgba(10, 132, 255, 0.4);
  }

  .thumb img {
    display: block;
    width: 160px;
    height: 100px;
    object-fit: cover;
  }

  .lightbox {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.85);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 200;
    cursor: pointer;
  }

  .lightbox-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    cursor: default;
  }

  .lightbox-content img {
    max-width: 85vw;
    max-height: 75vh;
    border-radius: 12px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  }

  .lightbox-nav {
    display: flex;
    gap: 16px;
    align-items: center;
  }

  .nav-btn {
    background: rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(20px);
    border: 0.5px solid rgba(255, 255, 255, 0.1);
    color: #f5f5f7;
    padding: 8px 18px;
    border-radius: 100px;
    cursor: pointer;
    font-size: 14px;
    font-family: inherit;
    transition: background 0.15s;
  }

  .nav-btn:hover {
    background: rgba(255, 255, 255, 0.18);
  }

  .nav-count {
    color: rgba(255, 255, 255, 0.5);
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }
</style>
