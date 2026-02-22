<script lang="ts">
  import { settings, models, fetchModels } from '../stores/settings.svelte'

  let searchQuery = $state('')

  let filtered = $derived(
    models.list
      .filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase()) || m.id.toLowerCase().includes(searchQuery.toLowerCase()))
      .slice(0, 50)
  )

  async function loadModels() {
    if (models.list.length === 0 && settings.apiKey) {
      await fetchModels()
    }
  }

  $effect(() => {
    if (settings.apiKey) loadModels()
  })
</script>

<div class="model-selector">
  <div class="field-label">Model</div>

  <div class="current-pill">
    {settings.modelId}
  </div>

  <input
    id="model-search"
    type="text"
    class="search-input"
    placeholder="Search models..."
    bind:value={searchQuery}
    onfocus={loadModels}
  />

  {#if models.loading}
    <div class="loading">Loading models...</div>
  {:else if filtered.length > 0}
    <div class="model-list">
      {#each filtered as model}
        <button
          class="model-row"
          class:selected={settings.modelId === model.id}
          onclick={() => settings.modelId = model.id}
        >
          <div class="model-info">
            <span class="model-name">{model.name}</span>
            <span class="model-id">{model.id}</span>
          </div>
          {#if settings.modelId === model.id}
            <span class="checkmark">{'\u2713'}</span>
          {/if}
        </button>
      {/each}
    </div>
  {:else if searchQuery}
    <div class="loading">No models match "{searchQuery}"</div>
  {/if}
</div>

<style>
  .model-selector {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .field-label {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.4);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    padding-left: 4px;
  }

  .current-pill {
    font-size: 13px;
    font-family: 'SF Mono', ui-monospace, monospace;
    color: #0a84ff;
    background: rgba(10, 132, 255, 0.1);
    padding: 6px 12px;
    border-radius: 8px;
    width: fit-content;
  }

  .search-input {
    background: rgba(118, 118, 128, 0.24);
    border: none;
    border-radius: 10px;
    padding: 10px 14px;
    color: #f5f5f7;
    font-size: 15px;
    outline: none;
    font-family: inherit;
    transition: background 0.15s;
  }

  .search-input::placeholder {
    color: rgba(255, 255, 255, 0.3);
  }

  .search-input:focus {
    background: rgba(118, 118, 128, 0.34);
  }

  .model-list {
    max-height: 260px;
    overflow-y: auto;
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
  }

  .model-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    background: none;
    border: none;
    border-bottom: 0.5px solid rgba(255, 255, 255, 0.04);
    color: #f5f5f7;
    cursor: pointer;
    text-align: left;
    width: 100%;
    transition: background 0.1s;
    font-family: inherit;
  }

  .model-row:last-child {
    border-bottom: none;
  }

  .model-row:hover {
    background: rgba(255, 255, 255, 0.04);
  }

  .model-row.selected {
    background: rgba(10, 132, 255, 0.08);
  }

  .model-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .model-name {
    font-size: 15px;
    font-weight: 400;
  }

  .model-id {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.35);
    font-family: 'SF Mono', ui-monospace, monospace;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .checkmark {
    color: #0a84ff;
    font-size: 16px;
    font-weight: 600;
    flex-shrink: 0;
  }

  .loading {
    font-size: 14px;
    color: rgba(255, 255, 255, 0.35);
    padding: 8px 4px;
  }
</style>
