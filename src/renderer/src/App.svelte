<script lang="ts">
  import { ui } from './stores/ui.svelte'
  import { loadSettings } from './stores/settings.svelte'
  import Sidebar from './components/Sidebar.svelte'
  import Dashboard from './views/Dashboard.svelte'
  import Analysis from './views/Analysis.svelte'
  import TestPlan from './views/TestPlan.svelte'
  import TestRunner from './views/TestRunner.svelte'
  import Settings from './views/Settings.svelte'

  loadSettings()
</script>

<div class="app">
  <Sidebar />
  <div class="main-col">
    <div class="titlebar-drag"></div>
    <main class="content">
      {#if ui.currentView === 'dashboard'}
        <Dashboard />
      {:else if ui.currentView === 'analysis'}
        <Analysis />
      {:else if ui.currentView === 'testplan'}
        <TestPlan />
      {:else if ui.currentView === 'runner'}
        <TestRunner />
      {:else if ui.currentView === 'settings'}
        <Settings />
      {/if}
    </main>
  </div>

  {#if ui.toast}
    <div class="toast toast-{ui.toast.type}">
      <div class="toast-pill">{ui.toast.message}</div>
    </div>
  {/if}
</div>

<style>
  :global(*) {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  :global(body) {
    background: #000000;
    color: #f5f5f7;
    font-family: -apple-system, 'SF Pro Display', 'SF Pro Text', 'Helvetica Neue', system-ui, sans-serif;
    font-size: 15px;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    overflow: hidden;
    letter-spacing: -0.01em;
  }

  :global(::-webkit-scrollbar) {
    width: 8px;
  }

  :global(::-webkit-scrollbar-track) {
    background: transparent;
  }

  :global(::-webkit-scrollbar-thumb) {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 4px;
  }

  :global(::-webkit-scrollbar-thumb:hover) {
    background: rgba(255, 255, 255, 0.18);
  }

  .app {
    display: flex;
    height: 100vh;
    overflow: hidden;
    background: #000000;
  }

  .main-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .titlebar-drag {
    height: 52px;
    flex-shrink: 0;
    -webkit-app-region: drag;
  }

  .content {
    flex: 1;
    overflow-y: auto;
    background: #000000;
  }

  .toast {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 300;
    animation: toastIn 0.35s cubic-bezier(0.32, 0.72, 0, 1);
  }

  .toast-pill {
    padding: 11px 20px;
    border-radius: 100px;
    font-size: 14px;
    font-weight: 500;
    backdrop-filter: blur(40px);
    -webkit-backdrop-filter: blur(40px);
  }

  .toast-info .toast-pill {
    background: rgba(30, 30, 34, 0.82);
    color: #0a84ff;
    border: 0.5px solid rgba(255, 255, 255, 0.08);
  }

  .toast-success .toast-pill {
    background: rgba(30, 30, 34, 0.82);
    color: #30d158;
    border: 0.5px solid rgba(255, 255, 255, 0.08);
  }

  .toast-error .toast-pill {
    background: rgba(30, 30, 34, 0.82);
    color: #ff453a;
    border: 0.5px solid rgba(255, 255, 255, 0.08);
  }

  @keyframes toastIn {
    from {
      transform: translateX(-50%) translateY(16px) scale(0.94);
      opacity: 0;
    }
    to {
      transform: translateX(-50%) translateY(0) scale(1);
      opacity: 1;
    }
  }
</style>
