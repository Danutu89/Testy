<script lang="ts">
  import { project, selectProject, analyzeProject } from '../stores/project.svelte'
  import { tests } from '../stores/tests.svelte'
  import { settings } from '../stores/settings.svelte'
  import { navigate, showToast } from '../stores/ui.svelte'
  import { formatBytes } from '../lib/utils'
  import Header from '../components/Header.svelte'

  async function handleAnalyze() {
    if (!project.folderPath) return
    if (!settings.apiKey) {
      showToast('Configure your API key in Settings first', 'error')
      navigate('settings')
      return
    }
    if (!tests.appUrl) {
      showToast('Enter the app URL first', 'error')
      return
    }
    await analyzeProject()
    if (project.analysis) {
      navigate('analysis')
    }
  }

  async function openRecent(path: string) {
    project.folderPath = path
    project.projectName = path.split('/').pop() || path.split('\\').pop() || path
    project.analysis = null
    project.error = null
    tests.plan = null
    try {
      project.info = await window.api.readProject(path)
      project.framework = project.info.framework

      // Load saved analysis if available
      const saved = await window.api.loadAnalysis(path)
      if (saved) {
        project.analysis = saved
      }

      // Load saved test plan if available
      const savedPlan = await window.api.loadTestPlan(path)
      if (savedPlan) {
        tests.plan = savedPlan
      }
    } catch (e) {
      project.error = String(e)
    }
  }
</script>

<Header />

<div class="view">
  <section class="hero">
    <h2>Test any web app with AI</h2>
    <p>Select your project, provide the app URL, and let AI generate and execute end-to-end tests automatically.</p>
  </section>

  <div class="cards-row">
    <section class="surface">
      <div class="surface-header">Project</div>
      <button class="ios-btn" onclick={selectProject}>
        Select Folder
      </button>

      {#if project.folderPath}
        <div class="inset-group" style="margin-top: 14px">
          <div class="inset-row">
            <span class="row-label">Path</span>
            <span class="row-value mono">{project.folderPath}</span>
          </div>
          {#if project.info}
            <div class="inset-row">
              <span class="row-label">Files</span>
              <span class="row-value">{project.info.fileCount} files ({formatBytes(project.info.totalSize)})</span>
            </div>
            <div class="inset-row">
              <span class="row-label">Framework</span>
              <span class="row-value accent">{project.info.framework}</span>
            </div>
          {/if}
        </div>
      {/if}
    </section>

    <section class="surface">
      <div class="surface-header">App URL</div>
      <input
        type="url"
        class="ios-input"
        placeholder="http://localhost:3000"
        bind:value={tests.appUrl}
      />
      <p class="footnote">The URL where your application is currently running.</p>
    </section>
  </div>

  <div class="analyze-action">
    <button
      class="ios-btn primary large"
      disabled={!project.folderPath || project.analyzing}
      onclick={handleAnalyze}
    >
      {#if project.analyzing}
        Analyzing...
      {:else}
        Analyze Project
      {/if}
    </button>
  </div>

  {#if project.error}
    <div class="error-surface">{project.error}</div>
  {/if}

  {#if settings.recentProjects.length > 0}
    <div class="section-label">Recent Projects</div>
    <div class="inset-group">
      {#each settings.recentProjects as recentPath}
        <button class="inset-row clickable" onclick={() => openRecent(recentPath)}>
          <div class="recent-info">
            <span class="recent-name">{recentPath.split('/').pop() || recentPath}</span>
            <span class="recent-path">{recentPath}</span>
          </div>
          <span class="row-chevron"></span>
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .view {
    max-width: 700px;
    margin: 0 auto;
    padding: 8px 28px 40px;
  }

  .hero {
    margin-bottom: 28px;
  }

  .hero h2 {
    font-size: 22px;
    font-weight: 600;
    color: #f5f5f7;
    margin: 0 0 6px;
    letter-spacing: -0.02em;
  }

  .hero p {
    color: rgba(255, 255, 255, 0.45);
    font-size: 15px;
    margin: 0;
    line-height: 1.45;
  }

  .cards-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 24px;
  }

  .surface {
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    padding: 18px;
  }

  .surface-header {
    font-size: 13px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.4);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    margin-bottom: 12px;
  }

  /* iOS-style button */
  .ios-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 9px 18px;
    border: none;
    border-radius: 100px;
    font-size: 15px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.15s ease;
    background: rgba(255, 255, 255, 0.1);
    color: #0a84ff;
    letter-spacing: -0.01em;
  }

  .ios-btn:hover {
    background: rgba(255, 255, 255, 0.14);
  }

  .ios-btn:active {
    transform: scale(0.97);
  }

  .ios-btn.primary {
    background: #0a84ff;
    color: #fff;
  }

  .ios-btn.primary:hover {
    background: #0070e0;
  }

  .ios-btn.primary:disabled {
    background: rgba(10, 132, 255, 0.3);
    color: rgba(255, 255, 255, 0.4);
    cursor: not-allowed;
    transform: none;
  }

  .ios-btn.large {
    padding: 13px 32px;
    font-size: 17px;
    font-weight: 600;
  }

  .ios-input {
    width: 100%;
    background: rgba(118, 118, 128, 0.24);
    border: none;
    border-radius: 10px;
    padding: 11px 14px;
    color: #f5f5f7;
    font-size: 15px;
    font-family: 'SF Mono', ui-monospace, monospace;
    outline: none;
    transition: background 0.15s;
    box-sizing: border-box;
  }

  .ios-input::placeholder {
    color: rgba(255, 255, 255, 0.3);
    font-family: inherit;
  }

  .ios-input:focus {
    background: rgba(118, 118, 128, 0.34);
  }

  .footnote {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.3);
    margin: 8px 0 0;
    line-height: 1.35;
  }

  .analyze-action {
    text-align: center;
    margin-bottom: 32px;
  }

  .error-surface {
    background: rgba(255, 69, 58, 0.08);
    border: 0.5px solid rgba(255, 69, 58, 0.2);
    border-radius: 12px;
    padding: 14px 18px;
    color: #ff6961;
    font-size: 14px;
    margin-bottom: 24px;
    line-height: 1.4;
  }

  .section-label {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.4);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    margin-bottom: 8px;
    padding-left: 4px;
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
    padding: 12px 16px;
    border-bottom: 0.5px solid rgba(255, 255, 255, 0.06);
    font-size: 15px;
    gap: 12px;
  }

  .inset-row:last-child {
    border-bottom: none;
  }

  .clickable {
    background: none;
    border: none;
    border-bottom: 0.5px solid rgba(255, 255, 255, 0.06);
    width: 100%;
    text-align: left;
    cursor: pointer;
    color: inherit;
    font-family: inherit;
    font-size: inherit;
    transition: background 0.1s;
  }

  .clickable:hover {
    background: rgba(255, 255, 255, 0.04);
  }

  .clickable:last-child {
    border-bottom: none;
  }

  .row-label {
    color: #f5f5f7;
    font-weight: 400;
    flex-shrink: 0;
  }

  .row-value {
    color: rgba(255, 255, 255, 0.45);
    text-align: right;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .row-value.mono {
    font-family: 'SF Mono', ui-monospace, monospace;
    font-size: 12px;
  }

  .row-value.accent {
    color: #0a84ff;
    font-weight: 500;
  }

  .recent-info {
    flex: 1;
    min-width: 0;
  }

  .recent-name {
    display: block;
    font-size: 15px;
    color: #f5f5f7;
    font-weight: 400;
  }

  .recent-path {
    display: block;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.3);
    font-family: 'SF Mono', ui-monospace, monospace;
    margin-top: 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row-chevron {
    width: 7px;
    height: 7px;
    border-right: 2px solid rgba(255, 255, 255, 0.2);
    border-bottom: 2px solid rgba(255, 255, 255, 0.2);
    transform: rotate(-45deg);
    flex-shrink: 0;
  }
</style>
