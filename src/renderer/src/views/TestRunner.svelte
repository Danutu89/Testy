<script lang="ts">
  import { tests, stopTests } from '../stores/tests.svelte'
  import { formatDuration } from '../lib/utils'
  import { buildRunReport } from '../lib/reportBuilder'
  import Header from '../components/Header.svelte'
  import TestResultCard from '../components/TestResultCard.svelte'

  const runResult = $derived(tests.runResult)

  let logContainer: HTMLDivElement | undefined = $state()
  let copiedFull = $state(false)

  async function copyFullReport() {
    if (!runResult) return
    const text = buildRunReport(runResult)
    await navigator.clipboard.writeText(text)
    copiedFull = true
    setTimeout(() => copiedFull = false, 2000)
  }

  $effect(() => {
    if (tests.logs.length && logContainer) {
      logContainer.scrollTop = logContainer.scrollHeight
    }
  })

  function formatToolCall(tc: any): string {
    if (!tc) return ''
    return `${tc.toolName}(${JSON.stringify(tc.args || {}).slice(0, 80)})`
  }
</script>

<Header />

<div class="view">
  {#if tests.running}
    <div class="running-surface">
      <div class="running-left">
        <span class="live-dot"></span>
        <div class="running-text">
          <span class="running-name">{tests.currentTestName || 'Starting...'}</span>
          <span class="running-step">Step {tests.currentStep}</span>
        </div>
      </div>
      <button class="ios-btn danger" onclick={stopTests}>Stop</button>
    </div>
  {/if}

  {#if runResult}
    <div class="stats-row">
      <div class="stat-card pass">
        <span class="stat-num">{runResult.passed}</span>
        <span class="stat-label">Passed</span>
      </div>
      <div class="stat-card fail">
        <span class="stat-num">{runResult.failed}</span>
        <span class="stat-label">Failed</span>
      </div>
      <div class="stat-card error">
        <span class="stat-num">{runResult.errors}</span>
        <span class="stat-label">Errors</span>
      </div>
      <div class="stat-card time">
        <span class="stat-num">{formatDuration(runResult.totalDuration)}</span>
        <span class="stat-label">Total</span>
      </div>
    </div>

    <div class="results-header">
      <span class="section-label" style="margin: 0">Results</span>
      <button class="copy-full-btn" onclick={copyFullReport}>
        {copiedFull ? 'Copied!' : 'Copy Full Report'}
      </button>
    </div>
    <div class="results">
      {#each runResult.results as result}
        <TestResultCard {result} />
      {/each}
    </div>
  {/if}

  <div class="section-label">Execution Log</div>
  <div class="log-surface" bind:this={logContainer}>
    {#if tests.logs.length === 0}
      <div class="log-empty">
        {tests.running ? 'Waiting for execution...' : 'Run tests to see output here.'}
      </div>
    {:else}
      {#each tests.logs as entry}
        <div class="log-line">
          <span class="log-time">{new Date(entry.timestamp).toLocaleTimeString()}</span>
          {#if entry.type === 'start'}
            <span class="log-tag start">START</span>
            <span class="log-msg">{entry.testCaseName}</span>
          {:else if entry.type === 'step'}
            <span class="log-tag step">S{entry.stepNumber}</span>
            {#if entry.toolCalls}
              {#each entry.toolCalls as tc}
                <span class="log-msg">{formatToolCall(tc)}</span>
              {/each}
            {/if}
          {:else if entry.type === 'complete'}
            <span class="log-tag {entry.status}">{entry.status?.toUpperCase()}</span>
            <span class="log-msg">{entry.testCaseName}</span>
          {/if}
        </div>
      {/each}
    {/if}
  </div>

  {#if tests.error}
    <div class="error-surface">{tests.error}</div>
  {/if}
</div>

<style>
  .view {
    max-width: 800px;
    padding: 8px 28px 40px;
  }

  .running-surface {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    padding: 14px 18px;
    margin-bottom: 20px;
  }

  .running-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .live-dot {
    width: 8px;
    height: 8px;
    background: #30d158;
    border-radius: 50%;
    box-shadow: 0 0 8px rgba(48, 209, 88, 0.5);
    animation: livePulse 2s ease-in-out infinite;
    flex-shrink: 0;
  }

  @keyframes livePulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.4; transform: scale(0.8); }
  }

  .running-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .running-name {
    font-size: 15px;
    font-weight: 500;
    color: #f5f5f7;
  }

  .running-step {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.35);
    font-variant-numeric: tabular-nums;
  }

  .ios-btn {
    padding: 8px 16px;
    border: none;
    border-radius: 100px;
    font-size: 14px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .ios-btn.danger {
    background: rgba(255, 69, 58, 0.14);
    color: #ff453a;
  }

  .ios-btn.danger:hover {
    background: rgba(255, 69, 58, 0.22);
  }

  .stats-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin-bottom: 24px;
  }

  .stat-card {
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    padding: 16px;
    text-align: center;
  }

  .stat-num {
    display: block;
    font-size: 32px;
    font-weight: 700;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
  }

  .stat-label {
    display: block;
    font-size: 12px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.35);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    margin-top: 4px;
  }

  .stat-card.pass .stat-num { color: #30d158; }
  .stat-card.fail .stat-num { color: #ff453a; }
  .stat-card.error .stat-num { color: #ff9f0a; }
  .stat-card.time .stat-num { color: #0a84ff; font-size: 22px; }

  .section-label {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.4);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    margin: 20px 0 8px;
    padding-left: 4px;
  }

  .results-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 20px 0 8px;
    padding-left: 4px;
  }

  .copy-full-btn {
    background: rgba(255, 255, 255, 0.06);
    border: 0.5px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    color: rgba(255, 255, 255, 0.6);
    font-size: 12px;
    font-family: inherit;
    padding: 5px 12px;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .copy-full-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.8);
  }

  .results {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .log-surface {
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    max-height: 400px;
    overflow-y: auto;
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 12px;
  }

  .log-empty {
    padding: 24px;
    text-align: center;
    color: rgba(255, 255, 255, 0.25);
    font-family: -apple-system, 'SF Pro Text', system-ui, sans-serif;
    font-size: 14px;
  }

  .log-line {
    display: flex;
    gap: 8px;
    padding: 5px 14px;
    border-bottom: 0.5px solid rgba(255, 255, 255, 0.03);
    align-items: baseline;
  }

  .log-time {
    color: rgba(255, 255, 255, 0.2);
    min-width: 68px;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }

  .log-tag {
    font-size: 10px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    text-transform: uppercase;
    min-width: 44px;
    text-align: center;
    letter-spacing: 0.02em;
  }

  .log-tag.start { background: rgba(10, 132, 255, 0.14); color: #0a84ff; }
  .log-tag.step { background: rgba(255, 255, 255, 0.06); color: rgba(255, 255, 255, 0.45); }
  .log-tag.pass { background: rgba(48, 209, 88, 0.14); color: #30d158; }
  .log-tag.fail { background: rgba(255, 69, 58, 0.14); color: #ff453a; }
  .log-tag.error { background: rgba(255, 159, 10, 0.14); color: #ff9f0a; }

  .log-msg {
    color: rgba(255, 255, 255, 0.55);
    word-break: break-all;
  }

  .error-surface {
    background: rgba(255, 69, 58, 0.08);
    border: 0.5px solid rgba(255, 69, 58, 0.2);
    border-radius: 12px;
    padding: 14px 18px;
    color: #ff6961;
    font-size: 14px;
    margin-top: 16px;
    line-height: 1.4;
  }
</style>
