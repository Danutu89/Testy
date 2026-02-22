<script lang="ts">
  import { ui } from '../stores/ui.svelte'

  const viewTitles: Record<string, string> = {
    dashboard: 'Dashboard',
    analysis: 'Analysis',
    testplan: 'Test Plan',
    runner: 'Test Runner',
    settings: 'Settings'
  }
</script>

<header class="header">
  <h1>{viewTitles[ui.currentView] || ''}</h1>
</header>

<style>
  .header {
    padding: 20px 28px 8px;
  }

  h1 {
    font-size: 28px;
    font-weight: 700;
    color: #f5f5f7;
    margin: 0;
    letter-spacing: -0.03em;
  }
</style>
