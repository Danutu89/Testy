<script lang="ts">
  import { tests, executeTests, generateTestPlan } from '../stores/tests.svelte'
  import { project } from '../stores/project.svelte'
  import { navigate, showToast } from '../stores/ui.svelte'
  import { settings } from '../stores/settings.svelte'
  import Header from '../components/Header.svelte'
  import TestCaseCard from '../components/TestCaseCard.svelte'

  const plan = $derived(tests.plan)
  let contextOpen = $state(false)

  async function handleRegenerate() {
    if (!project.analysis) {
      showToast('No analysis available — go to Analysis first', 'error')
      return
    }
    if (!settings.apiKey) {
      showToast('Configure your API key in Settings first', 'error')
      return
    }
    await generateTestPlan(project.analysis)
  }

  function runAll() {
    executeTests()
    navigate('runner')
  }

  function runSelected() {
    executeTests()
    navigate('runner')
  }

  const totalTests = $derived(
    plan?.testSuites.reduce((sum, s) => sum + s.testCases.length, 0) ?? 0
  )

  const enabledTests = $derived(
    totalTests - Object.keys(tests.disabledTests).length
  )
</script>

<Header />

<div class="view">
  {#if plan}
    <div class="title-row">
      <div>
        <span class="count-label">{enabledTests} of {totalTests} tests enabled</span>
      </div>
      <div class="actions">
        <button class="ios-btn" onclick={handleRegenerate} disabled={tests.generating || tests.running}>
          {tests.generating ? 'Regenerating...' : 'Regenerate'}
        </button>
        <button class="ios-btn" onclick={runSelected} disabled={tests.running || tests.generating || enabledTests === 0}>
          Run Selected
        </button>
        <button class="ios-btn primary" onclick={runAll} disabled={tests.running || tests.generating}>
          Run All
        </button>
      </div>
    </div>

    <details class="context-section" bind:open={contextOpen}>
      <summary class="context-header">
        <span class="context-title">Test Context</span>
        <span class="context-hint">{tests.customContext ? 'Configured' : 'Optional'}</span>
        <span class="chevron"></span>
      </summary>
      <div class="context-body">
        <textarea
          class="context-textarea"
          placeholder="Add context for AI test generation:&#10;&#10;- Account credentials (email: test@example.com, password: Test123!)&#10;- Test data or seed values&#10;- Custom flow instructions&#10;- Pages to skip or focus on"
          bind:value={tests.customContext}
        ></textarea>
      </div>
    </details>

    {#if tests.generating}
      <div class="generating-indicator">
        <span class="log-spinner"></span>
        <span>Regenerating test plan...</span>
      </div>
    {/if}

    <div class="suites">
      {#each plan.testSuites as suite}
        <div class="suite">
          <div class="suite-header">
            <span class="suite-name">{suite.name}</span>
            <span class="suite-meta">
              <span class="suite-count">{suite.testCases.length}</span>
              <span class="suite-priority" class:critical={suite.priority === 'critical'} class:high={suite.priority === 'high'}>
                {suite.priority}
              </span>
            </span>
          </div>
          <div class="suite-tests">
            {#each suite.testCases as testCase}
              <TestCaseCard {testCase} priority={suite.priority} />
            {/each}
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <div class="empty">
      <p>No test plan generated yet</p>
      <button class="ios-btn primary" onclick={() => navigate('analysis')}>Go to Analysis</button>
    </div>
  {/if}
</div>

<style>
  .view {
    max-width: 800px;
    padding: 8px 28px 40px;
  }

  .title-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
  }

  .count-label {
    font-size: 15px;
    color: rgba(255, 255, 255, 0.45);
  }

  .actions {
    display: flex;
    gap: 8px;
  }

  .ios-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 8px 16px;
    border: none;
    border-radius: 100px;
    font-size: 14px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.15s ease;
    background: rgba(255, 255, 255, 0.1);
    color: #0a84ff;
  }

  .ios-btn:hover { background: rgba(255, 255, 255, 0.14); }
  .ios-btn:active { transform: scale(0.97); }
  .ios-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

  .ios-btn.primary {
    background: #0a84ff;
    color: #fff;
  }

  .ios-btn.primary:hover { background: #0070e0; }
  .ios-btn.primary:disabled { background: rgba(10, 132, 255, 0.3); color: rgba(255, 255, 255, 0.4); }

  .context-section {
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    margin-bottom: 20px;
    overflow: hidden;
  }

  .context-header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 16px;
    cursor: pointer;
    list-style: none;
    font-size: 14px;
  }

  .context-header::-webkit-details-marker {
    display: none;
  }

  .context-title {
    color: #f5f5f7;
    font-weight: 500;
  }

  .context-hint {
    flex: 1;
    text-align: right;
    font-size: 13px;
    color: rgba(255, 255, 255, 0.3);
  }

  .chevron {
    width: 7px;
    height: 7px;
    border-right: 2px solid rgba(255, 255, 255, 0.25);
    border-bottom: 2px solid rgba(255, 255, 255, 0.25);
    transform: rotate(-45deg);
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }

  details[open] .chevron {
    transform: rotate(45deg);
  }

  .context-body {
    padding: 0 16px 14px;
  }

  .context-textarea {
    width: 100%;
    min-height: 100px;
    background: rgba(118, 118, 128, 0.24);
    border: none;
    border-radius: 10px;
    padding: 11px 14px;
    color: #f5f5f7;
    font-size: 13px;
    font-family: 'SF Mono', ui-monospace, monospace;
    outline: none;
    resize: vertical;
    box-sizing: border-box;
    line-height: 1.5;
  }

  .context-textarea::placeholder {
    color: rgba(255, 255, 255, 0.25);
  }

  .context-textarea:focus {
    background: rgba(118, 118, 128, 0.34);
  }

  .generating-indicator {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 16px;
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.6);
    margin-bottom: 20px;
  }

  .log-spinner {
    width: 12px;
    height: 12px;
    border: 2px solid rgba(10, 132, 255, 0.3);
    border-top-color: #0a84ff;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    flex-shrink: 0;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .suites {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .suite-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
    padding: 0 4px;
  }

  .suite-name {
    font-size: 17px;
    font-weight: 600;
    color: #f5f5f7;
    letter-spacing: -0.02em;
  }

  .suite-meta {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .suite-count {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.35);
    font-variant-numeric: tabular-nums;
  }

  .suite-priority {
    font-size: 12px;
    font-weight: 600;
    text-transform: capitalize;
    color: #0a84ff;
  }

  .suite-priority.critical { color: #ff453a; }
  .suite-priority.high { color: #ff9f0a; }

  .suite-tests {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .empty {
    text-align: center;
    padding: 60px 20px;
    color: rgba(255, 255, 255, 0.35);
    font-size: 15px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
</style>
