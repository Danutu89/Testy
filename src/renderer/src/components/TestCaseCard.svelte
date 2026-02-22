<script lang="ts">
  import type { TestCase } from '../../../main/schemas/testPlan'
  import { tests, toggleTest } from '../stores/tests.svelte'

  let { testCase, priority = 'medium' }: { testCase: TestCase; priority?: string } = $props()

  let expanded = $state(false)
  let enabled = $derived(!tests.disabledTests[testCase.id])

  const priorityLabel: Record<string, { color: string; bg: string }> = {
    critical: { color: '#ff453a', bg: 'rgba(255, 69, 58, 0.12)' },
    high: { color: '#ff9f0a', bg: 'rgba(255, 159, 10, 0.12)' },
    medium: { color: '#0a84ff', bg: 'rgba(10, 132, 255, 0.12)' },
    low: { color: 'rgba(255, 255, 255, 0.4)', bg: 'rgba(255, 255, 255, 0.06)' }
  }

  const p = $derived(priorityLabel[priority] || priorityLabel.medium)
</script>

<div class="card" class:disabled={!enabled}>
  <div class="card-row">
    <button
      class="toggle"
      class:on={enabled}
      onclick={() => toggleTest(testCase.id)}
      role="switch"
      aria-checked={enabled}
      aria-label="Toggle test {testCase.name}"
    >
      <span class="toggle-knob"></span>
    </button>

    <button class="card-content" onclick={() => expanded = !expanded}>
      <span class="card-title">{testCase.name}</span>
      <span class="badge" style:color={p.color} style:background={p.bg}>{priority}</span>
      <span class="chevron" class:open={expanded}></span>
    </button>
  </div>

  {#if expanded}
    <div class="card-detail">
      <p class="description">{testCase.description}</p>

      {#if testCase.preconditions.length > 0}
        <div class="section">
          <div class="section-label">Preconditions</div>
          <div class="inset-group">
            {#each testCase.preconditions as pre}
              <div class="inset-row">{pre}</div>
            {/each}
          </div>
        </div>
      {/if}

      <div class="section">
        <div class="section-label">Steps</div>
        <div class="inset-group">
          {#each testCase.steps as step, i}
            <div class="inset-row step-row">
              <span class="step-num">{i + 1}</span>
              <span class="step-action">{step.action}</span>
              <span class="step-target">{step.target}</span>
              {#if step.value}
                <span class="step-value">{step.value}</span>
              {/if}
            </div>
          {/each}
        </div>
      </div>

      <div class="section">
        <div class="section-label">Expected Outcome</div>
        <div class="inset-group">
          <div class="inset-row">{testCase.expectedOutcome}</div>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .card {
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    overflow: hidden;
    transition: opacity 0.2s ease;
  }

  .card.disabled {
    opacity: 0.4;
  }

  .card-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
  }

  /* iOS toggle switch */
  .toggle {
    width: 42px;
    height: 26px;
    border-radius: 13px;
    background: rgba(120, 120, 128, 0.32);
    border: none;
    cursor: pointer;
    position: relative;
    flex-shrink: 0;
    transition: background 0.2s ease;
    padding: 0;
  }

  .toggle.on {
    background: #30d158;
  }

  .toggle-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 22px;
    height: 22px;
    border-radius: 11px;
    background: #fff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .toggle.on .toggle-knob {
    transform: translateX(16px);
  }

  .card-content {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    background: none;
    border: none;
    color: #f5f5f7;
    cursor: pointer;
    text-align: left;
    padding: 0;
    font-size: 15px;
    font-family: inherit;
  }

  .card-title {
    flex: 1;
    font-weight: 400;
    letter-spacing: -0.01em;
  }

  .badge {
    font-size: 12px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 6px;
    text-transform: capitalize;
    letter-spacing: -0.01em;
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

  .card-detail {
    padding: 0 16px 16px;
  }

  .description {
    color: rgba(255, 255, 255, 0.5);
    font-size: 14px;
    margin: 0 0 16px;
    line-height: 1.5;
  }

  .section {
    margin-bottom: 16px;
  }

  .section:last-child {
    margin-bottom: 0;
  }

  .section-label {
    font-size: 13px;
    font-weight: 400;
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

  .inset-row {
    padding: 10px 14px;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.8);
    border-bottom: 0.5px solid rgba(255, 255, 255, 0.06);
    line-height: 1.4;
  }

  .inset-row:last-child {
    border-bottom: none;
  }

  .step-row {
    display: flex;
    gap: 8px;
    align-items: baseline;
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 12px;
  }

  .step-num {
    color: rgba(255, 255, 255, 0.25);
    min-width: 16px;
  }

  .step-action {
    color: #0a84ff;
    font-weight: 600;
  }

  .step-target {
    color: rgba(255, 255, 255, 0.7);
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .step-value {
    color: #30d158;
  }
</style>
