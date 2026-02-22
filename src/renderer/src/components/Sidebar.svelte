<script lang="ts">
  import { ui, navigate, type ViewName } from '../stores/ui.svelte'
  import { project } from '../stores/project.svelte'
  import { tests } from '../stores/tests.svelte'

  const navItems: { id: ViewName; label: string; symbol: string }[] = [
    { id: 'dashboard', label: 'Dashboard', symbol: 'house' },
    { id: 'analysis', label: 'Analysis', symbol: 'cpu' },
    { id: 'testplan', label: 'Test Plan', symbol: 'list.clipboard' },
    { id: 'runner', label: 'Runner', symbol: 'play' },
    { id: 'settings', label: 'Settings', symbol: 'gear' }
  ]

  const sfSymbols: Record<string, string> = {
    'house': '\u{2302}',
    'cpu': '\u{2699}',
    'list.clipboard': '\u{2630}',
    'play': '\u{25B6}',
    'gear': '\u{2699}'
  }
</script>

<aside class="sidebar">
  <div class="traffic-light-spacer"></div>

  <div class="sidebar-brand">
    <div class="brand-icon">B</div>
    <span class="brand-text">BrowserAuto</span>
  </div>

  {#if project.folderPath}
    <div class="project-pill">
      <div class="project-name">{project.projectName}</div>
      {#if project.framework && project.framework !== 'unknown'}
        <div class="project-meta">{project.framework}</div>
      {/if}
    </div>
  {/if}

  <nav class="nav">
    {#each navItems as item}
      <button
        class="nav-item"
        class:active={ui.currentView === item.id}
        onclick={() => navigate(item.id)}
      >
        <span class="nav-label">{item.label}</span>
        {#if item.id === 'runner' && tests.running}
          <span class="live-indicator"></span>
        {/if}
      </button>
    {/each}
  </nav>

  <div class="sidebar-footer">
    {#if tests.runResult}
      <div class="run-chips">
        <span class="chip pass">{tests.runResult.passed} passed</span>
        <span class="chip fail">{tests.runResult.failed} failed</span>
      </div>
    {/if}
  </div>
</aside>

<style>
  .sidebar {
    width: 220px;
    min-width: 220px;
    background: rgba(28, 28, 30, 0.72);
    backdrop-filter: blur(40px) saturate(180%);
    -webkit-backdrop-filter: blur(40px) saturate(180%);
    border-right: 0.5px solid rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    height: 100vh;
    -webkit-app-region: drag;
    user-select: none;
  }

  .traffic-light-spacer {
    height: 52px;
    flex-shrink: 0;
  }

  .sidebar-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 16px 16px;
    -webkit-app-region: no-drag;
  }

  .brand-icon {
    width: 28px;
    height: 28px;
    background: linear-gradient(135deg, #0a84ff, #5e5ce6);
    border-radius: 7px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 700;
    color: #fff;
    flex-shrink: 0;
  }

  .brand-text {
    font-size: 15px;
    font-weight: 600;
    color: #f5f5f7;
    letter-spacing: -0.02em;
  }

  .project-pill {
    margin: 0 12px 12px;
    padding: 10px 12px;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    -webkit-app-region: no-drag;
  }

  .project-name {
    font-size: 13px;
    font-weight: 600;
    color: #f5f5f7;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .project-meta {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.45);
    margin-top: 2px;
  }

  .nav {
    flex: 1;
    padding: 4px 8px;
    display: flex;
    flex-direction: column;
    gap: 1px;
    -webkit-app-region: no-drag;
  }

  .nav-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 12px;
    border: none;
    background: none;
    border-radius: 8px;
    color: rgba(255, 255, 255, 0.55);
    cursor: pointer;
    font-size: 14px;
    font-weight: 400;
    text-align: left;
    transition: all 0.15s ease;
    position: relative;
    font-family: inherit;
    letter-spacing: -0.01em;
  }

  .nav-item:hover {
    background: rgba(255, 255, 255, 0.06);
    color: #f5f5f7;
  }

  .nav-item.active {
    background: rgba(10, 132, 255, 0.18);
    color: #0a84ff;
    font-weight: 500;
  }

  .nav-label {
    flex: 1;
  }

  .live-indicator {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #30d158;
    box-shadow: 0 0 6px rgba(48, 209, 88, 0.5);
    animation: livePulse 2s ease-in-out infinite;
  }

  @keyframes livePulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.5; transform: scale(0.85); }
  }

  .sidebar-footer {
    padding: 12px;
    -webkit-app-region: no-drag;
  }

  .run-chips {
    display: flex;
    gap: 6px;
  }

  .chip {
    font-size: 12px;
    font-weight: 500;
    padding: 4px 10px;
    border-radius: 100px;
    letter-spacing: -0.01em;
  }

  .chip.pass {
    background: rgba(48, 209, 88, 0.14);
    color: #30d158;
  }

  .chip.fail {
    background: rgba(255, 69, 58, 0.14);
    color: #ff453a;
  }
</style>
