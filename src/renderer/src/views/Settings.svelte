<script lang="ts">
  import { settings, saveSettings } from '../stores/settings.svelte'
  import { showToast } from '../stores/ui.svelte'
  import Header from '../components/Header.svelte'
  import ModelSelector from '../components/ModelSelector.svelte'

  let apiKeyVisible = $state(false)
  let configCopied = $state(false)

  const mcpConfig = JSON.stringify({
    mcpServers: {
      browserauto: {
        type: 'url',
        url: 'http://localhost:3100/mcp'
      }
    }
  }, null, 2)

  async function handleSave() {
    await saveSettings()
    showToast('Settings saved', 'success')
  }

  async function copyConfig() {
    await navigator.clipboard.writeText(mcpConfig)
    configCopied = true
    setTimeout(() => { configCopied = false }, 2000)
  }
</script>

<Header />

<div class="view">
  <form onsubmit={(e) => { e.preventDefault(); handleSave() }}>

    <div class="section-label">OpenRouter API</div>
    <div class="inset-group">
      <div class="inset-row">
        <span class="row-label">API Key</span>
        <div class="row-input-group">
          <input
            id="apiKey"
            type={apiKeyVisible ? 'text' : 'password'}
            class="inline-input"
            placeholder="sk-or-..."
            bind:value={settings.apiKey}
          />
          <button type="button" class="reveal-btn" onclick={() => apiKeyVisible = !apiKeyVisible}>
            {apiKeyVisible ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
    </div>
    <div class="footnote">
      Get your key at <a href="https://openrouter.ai/keys" target="_blank">openrouter.ai/keys</a>
    </div>

    <div style="margin-top: 20px">
      <ModelSelector />
    </div>

    <div class="section-label">Browser</div>
    <div class="inset-group">
      <label class="inset-row toggle-row">
        <span class="row-label">Headless Mode</span>
        <button
          type="button"
          class="ios-toggle"
          class:on={settings.headless}
          onclick={() => settings.headless = !settings.headless}
          role="switch"
          aria-checked={settings.headless}
          aria-label="Toggle headless mode"
        >
          <span class="toggle-knob"></span>
        </button>
      </label>
    </div>
    <div class="footnote">When off, you'll see the Chromium window during test execution.</div>

    <div class="section-label">MCP Server</div>
    <div class="inset-group">
      <div class="inset-row">
        <span class="row-label">Status</span>
        <span class="mcp-status"><span class="status-dot"></span> Running on port 3100</span>
      </div>
    </div>
    <div class="footnote">
      Add this to your <code>.claude/settings.json</code> to connect Claude Code:
    </div>
    <div class="config-block">
      <pre>{mcpConfig}</pre>
      <button type="button" class="copy-btn" onclick={copyConfig}>
        {configCopied ? 'Copied!' : 'Copy'}
      </button>
    </div>

    <div class="save-row">
      <button type="submit" class="ios-btn primary">Save Settings</button>
    </div>
  </form>
</div>

<style>
  .view {
    max-width: 560px;
    padding: 8px 28px 40px;
  }

  .section-label {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.4);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    margin: 24px 0 8px;
    padding-left: 4px;
  }

  .section-label:first-of-type {
    margin-top: 8px;
  }

  .inset-group {
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    overflow: hidden;
  }

  .inset-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 11px 16px;
    border-bottom: 0.5px solid rgba(255, 255, 255, 0.06);
    font-size: 15px;
    gap: 12px;
  }

  .inset-row:last-child {
    border-bottom: none;
  }

  .row-label {
    color: #f5f5f7;
    font-weight: 400;
    flex-shrink: 0;
  }

  .row-input-group {
    display: flex;
    gap: 8px;
    flex: 1;
    min-width: 0;
    justify-content: flex-end;
  }

  .inline-input {
    background: rgba(118, 118, 128, 0.24);
    border: none;
    border-radius: 8px;
    padding: 7px 10px;
    color: #f5f5f7;
    font-size: 14px;
    font-family: 'SF Mono', ui-monospace, monospace;
    outline: none;
    flex: 1;
    min-width: 0;
    transition: background 0.15s;
  }

  .inline-input::placeholder {
    color: rgba(255, 255, 255, 0.25);
  }

  .inline-input:focus {
    background: rgba(118, 118, 128, 0.34);
  }

  .reveal-btn {
    background: rgba(255, 255, 255, 0.08);
    border: none;
    border-radius: 8px;
    padding: 6px 12px;
    color: #0a84ff;
    font-size: 13px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.15s;
  }

  .reveal-btn:hover {
    background: rgba(255, 255, 255, 0.12);
  }

  .footnote {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.3);
    margin: 8px 0 0;
    padding-left: 4px;
    line-height: 1.35;
  }

  .footnote a {
    color: #0a84ff;
    text-decoration: none;
  }

  .footnote a:hover {
    text-decoration: underline;
  }

  .toggle-row {
    cursor: pointer;
  }

  /* iOS toggle */
  .ios-toggle {
    width: 51px;
    height: 31px;
    border-radius: 15.5px;
    background: rgba(120, 120, 128, 0.32);
    border: none;
    cursor: pointer;
    position: relative;
    flex-shrink: 0;
    transition: background 0.2s ease;
    padding: 0;
  }

  .ios-toggle.on {
    background: #30d158;
  }

  .toggle-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 27px;
    height: 27px;
    border-radius: 13.5px;
    background: #fff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25), 0 0 1px rgba(0, 0, 0, 0.1);
    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .ios-toggle.on .toggle-knob {
    transform: translateX(20px);
  }

  .mcp-status {
    display: flex;
    align-items: center;
    gap: 8px;
    color: rgba(255, 255, 255, 0.6);
    font-size: 14px;
  }

  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #30d158;
    flex-shrink: 0;
  }

  .footnote code {
    background: rgba(118, 118, 128, 0.24);
    padding: 1px 6px;
    border-radius: 4px;
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 12px;
  }

  .config-block {
    position: relative;
    margin-top: 8px;
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    overflow: hidden;
  }

  .config-block pre {
    margin: 0;
    padding: 14px 16px;
    color: rgba(255, 255, 255, 0.7);
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 12px;
    line-height: 1.5;
    overflow-x: auto;
    white-space: pre;
  }

  .copy-btn {
    position: absolute;
    top: 8px;
    right: 8px;
    background: rgba(255, 255, 255, 0.08);
    border: none;
    border-radius: 8px;
    padding: 5px 12px;
    color: #0a84ff;
    font-size: 12px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    transition: background 0.15s;
  }

  .copy-btn:hover {
    background: rgba(255, 255, 255, 0.12);
  }

  .save-row {
    margin-top: 28px;
  }

  .ios-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 12px 28px;
    border: none;
    border-radius: 100px;
    font-size: 17px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.15s ease;
    letter-spacing: -0.01em;
  }

  .ios-btn.primary {
    background: #0a84ff;
    color: #fff;
  }

  .ios-btn.primary:hover {
    background: #0070e0;
  }

  .ios-btn.primary:active {
    transform: scale(0.97);
  }
</style>
