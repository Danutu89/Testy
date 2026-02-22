<script lang="ts">
  import type { TestResult } from '../../../main/schemas/testResult'
  import { formatDuration } from '../lib/utils'
  import { buildTestReport } from '../lib/reportBuilder'

  let { result }: { result: TestResult } = $props()
  let expanded = $state(false)
  let showConsole = $state(false)
  let showNetwork = $state(false)
  let showPageErrors = $state(false)
  let copied = $state(false)

  const statusConfig = {
    pass: { icon: '\u2713', color: '#30d158', bg: 'rgba(48, 209, 88, 0.14)', label: 'Passed' },
    fail: { icon: '\u2717', color: '#ff453a', bg: 'rgba(255, 69, 58, 0.14)', label: 'Failed' },
    error: { icon: '!', color: '#ff9f0a', bg: 'rgba(255, 159, 10, 0.14)', label: 'Error' }
  }

  const s = $derived(statusConfig[result.status])
  const consoleErrors = $derived(result.consoleLogs?.filter(l => l.level === 'error' || l.level === 'warn') ?? [])
  const hasIssues = $derived(consoleErrors.length > 0 || (result.networkErrors?.length ?? 0) > 0 || (result.pageErrors?.length ?? 0) > 0)

  async function copyReport() {
    const text = buildTestReport(result)
    await navigator.clipboard.writeText(text)
    copied = true
    setTimeout(() => copied = false, 2000)
  }
</script>

<div class="result-card">
  <button class="result-row" onclick={() => expanded = !expanded}>
    <span class="status-badge" style:color={s.color} style:background={s.bg}>
      {s.icon}
    </span>
    <span class="result-name">{result.testCaseName}</span>
    {#if hasIssues}
      <span class="issue-count">{consoleErrors.length + (result.networkErrors?.length ?? 0) + (result.pageErrors?.length ?? 0)}</span>
    {/if}
    <span class="result-duration">{formatDuration(result.duration)}</span>
    <span class="chevron" class:open={expanded}></span>
  </button>

  {#if expanded}
    <div class="result-detail">
      {#if result.errorDetails}
        <div class="error-block">
          <pre>{result.errorDetails}</pre>
        </div>
      {/if}

      {#if result.stepResults.length > 0}
        <div class="section-label">Execution Log</div>
        <div class="inset-group">
          {#each result.stepResults as step}
            <div class="log-row">
              <span class="log-num">#{step.stepNumber + 1}</span>
              <span class="log-action">{step.action}</span>
              <span class="log-target">{step.target}</span>
            </div>
          {/each}
        </div>
      {/if}

      {#if consoleErrors.length > 0}
        <button class="collapsible-header" onclick={() => showConsole = !showConsole}>
          <span class="section-label" style="margin: 0">Console Errors ({consoleErrors.length})</span>
          <span class="chevron-sm" class:open={showConsole}></span>
        </button>
        {#if showConsole}
          <div class="inset-group event-group">
            {#each consoleErrors as log}
              <div class="event-row">
                <span class="event-badge" class:warn={log.level === 'warn'} class:err={log.level === 'error'}>
                  {log.level === 'warn' ? 'WARN' : 'ERR'}
                </span>
                <span class="event-text">{log.text}</span>
                {#if log.url}
                  <span class="event-loc">{log.url}{log.lineNumber != null ? ':' + log.lineNumber : ''}</span>
                {/if}
              </div>
            {/each}
          </div>
        {/if}
      {/if}

      {#if result.networkErrors && result.networkErrors.length > 0}
        <button class="collapsible-header" onclick={() => showNetwork = !showNetwork}>
          <span class="section-label" style="margin: 0">Network Errors ({result.networkErrors.length})</span>
          <span class="chevron-sm" class:open={showNetwork}></span>
        </button>
        {#if showNetwork}
          <div class="inset-group event-group">
            {#each result.networkErrors as ne}
              <div class="event-row">
                <span class="event-badge" class:err={ne.failed} class:warn={!ne.failed}>
                  {ne.failed ? 'FAIL' : ne.status}
                </span>
                <span class="event-method">{ne.method}</span>
                <span class="event-text">{ne.url}</span>
                {#if ne.failed && ne.failureText}
                  <span class="event-loc">{ne.failureText}</span>
                {/if}
              </div>
            {/each}
          </div>
        {/if}
      {/if}

      {#if result.pageErrors && result.pageErrors.length > 0}
        <button class="collapsible-header" onclick={() => showPageErrors = !showPageErrors}>
          <span class="section-label" style="margin: 0">Runtime Errors ({result.pageErrors.length})</span>
          <span class="chevron-sm" class:open={showPageErrors}></span>
        </button>
        {#if showPageErrors}
          <div class="inset-group event-group">
            {#each result.pageErrors as pe}
              <div class="event-row stack-row">
                <span class="event-badge err">ERR</span>
                <div class="event-stack">
                  <span class="event-text">{pe.message}</span>
                  {#if pe.stack}
                    <pre class="stack-trace">{pe.stack}</pre>
                  {/if}
                </div>
              </div>
            {/each}
          </div>
        {/if}
      {/if}

      {#if result.screenshots.length > 0}
        <div class="section-label" style="margin-top: 14px">Screenshots</div>
        <div class="screenshot-row">
          {#each result.screenshots as screenshot, i}
            <img
              src="data:image/png;base64,{screenshot}"
              alt="Screenshot {i + 1}"
              class="screenshot"
            />
          {/each}
        </div>
      {/if}

      <div class="actions-row">
        <button class="copy-btn" onclick={copyReport}>
          {copied ? 'Copied!' : 'Copy Report'}
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .result-card {
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    overflow: hidden;
  }

  .result-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: none;
    border: none;
    color: #f5f5f7;
    cursor: pointer;
    width: 100%;
    text-align: left;
    font-size: 15px;
    font-family: inherit;
  }

  .status-badge {
    width: 26px;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 700;
    flex-shrink: 0;
  }

  .result-name {
    flex: 1;
    font-weight: 400;
    letter-spacing: -0.01em;
  }

  .issue-count {
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 11px;
    font-weight: 600;
    color: #ff9f0a;
    background: rgba(255, 159, 10, 0.14);
    padding: 2px 7px;
    border-radius: 6px;
    flex-shrink: 0;
  }

  .result-duration {
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.35);
    font-variant-numeric: tabular-nums;
  }

  .chevron {
    width: 8px;
    height: 8px;
    border-right: 2px solid rgba(255, 255, 255, 0.3);
    border-bottom: 2px solid rgba(255, 255, 255, 0.3);
    transform: rotate(-45deg);
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }

  .chevron.open {
    transform: rotate(45deg);
  }

  .result-detail {
    padding: 0 16px 16px;
  }

  .error-block {
    background: rgba(255, 69, 58, 0.08);
    border: 0.5px solid rgba(255, 69, 58, 0.2);
    border-radius: 10px;
    padding: 12px;
    margin-bottom: 14px;
  }

  .error-block pre {
    margin: 0;
    font-size: 12px;
    color: #ff6961;
    white-space: pre-wrap;
    font-family: 'SF Mono', ui-monospace, monospace;
    line-height: 1.5;
  }

  .section-label {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.4);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    margin-bottom: 6px;
    padding-left: 4px;
  }

  .inset-group {
    background: rgba(0, 0, 0, 0.25);
    border-radius: 10px;
    overflow: hidden;
  }

  .log-row {
    display: flex;
    gap: 8px;
    padding: 8px 14px;
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.6);
    border-bottom: 0.5px solid rgba(255, 255, 255, 0.04);
    align-items: baseline;
  }

  .log-row:last-child {
    border-bottom: none;
  }

  .log-num { color: rgba(255, 255, 255, 0.2); min-width: 24px; }
  .log-action { color: #0a84ff; font-weight: 500; }
  .log-target { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .collapsible-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    background: none;
    border: none;
    cursor: pointer;
    padding: 10px 4px 6px;
    font-family: inherit;
  }

  .chevron-sm {
    width: 6px;
    height: 6px;
    border-right: 1.5px solid rgba(255, 255, 255, 0.3);
    border-bottom: 1.5px solid rgba(255, 255, 255, 0.3);
    transform: rotate(-45deg);
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }

  .chevron-sm.open {
    transform: rotate(45deg);
  }

  .event-group {
    margin-bottom: 4px;
  }

  .event-row {
    display: flex;
    gap: 8px;
    padding: 6px 14px;
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.6);
    border-bottom: 0.5px solid rgba(255, 255, 255, 0.04);
    align-items: baseline;
  }

  .event-row:last-child {
    border-bottom: none;
  }

  .event-row.stack-row {
    align-items: flex-start;
  }

  .event-badge {
    font-size: 10px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
    flex-shrink: 0;
    text-align: center;
    min-width: 32px;
  }

  .event-badge.err {
    background: rgba(255, 69, 58, 0.14);
    color: #ff453a;
  }

  .event-badge.warn {
    background: rgba(255, 159, 10, 0.14);
    color: #ff9f0a;
  }

  .event-method {
    color: #0a84ff;
    font-weight: 500;
    flex-shrink: 0;
  }

  .event-text {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .event-loc {
    color: rgba(255, 255, 255, 0.25);
    font-size: 11px;
    flex-shrink: 0;
    max-width: 200px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .event-stack {
    flex: 1;
    min-width: 0;
  }

  .stack-trace {
    margin: 4px 0 0;
    font-size: 11px;
    color: rgba(255, 255, 255, 0.3);
    white-space: pre-wrap;
    word-break: break-all;
    line-height: 1.4;
  }

  .screenshot-row {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .screenshot {
    width: 160px;
    height: 100px;
    object-fit: cover;
    border-radius: 8px;
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    flex-shrink: 0;
  }

  .actions-row {
    display: flex;
    justify-content: flex-end;
    margin-top: 12px;
  }

  .copy-btn {
    background: rgba(255, 255, 255, 0.06);
    border: 0.5px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    color: rgba(255, 255, 255, 0.6);
    font-size: 12px;
    font-family: inherit;
    padding: 6px 14px;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .copy-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.8);
  }
</style>
