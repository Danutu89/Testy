<script lang="ts">
	import { project, analyzeProject } from "../stores/project.svelte";
	import { tests, generateTestPlan } from "../stores/tests.svelte";
	import { navigate, showToast } from "../stores/ui.svelte";
	import { settings } from "../stores/settings.svelte";
	import Header from "../components/Header.svelte";

	let contextOpen = $state(false);

	const analysis = $derived(project.analysis);
	const lastLog = $derived(
		project.explorationLog[project.explorationLog.length - 1],
	);
	const isStructuring = $derived(lastLog?.step === -1);

	async function handleGenerate() {
		if (!analysis) {
			showToast("Analysis not available", "error");
			return;
		}
		if (!settings.apiKey) {
			showToast("Configure your API key in Settings first", "error");
			return;
		}
		await generateTestPlan(analysis);
		if (tests.plan) {
			navigate("testplan");
		}
	}

	async function reanalyze() {
		await analyzeProject();
	}
</script>

<Header />

<div class="view">
	{#if project.analyzing}
		<div class="exploration-section">
			<div class="section-label">
				{isStructuring ? "Generating Analysis" : "Exploring Project"}
			</div>
			<div class="exploration-log">
				{#each project.explorationLog as entry}
					<div class="log-entry" class:structuring={entry.step === -1}>
						{#if entry.step >= 0}
							<span class="log-step">Step {entry.step}</span>
						{/if}
						<span class="log-message">{entry.message}</span>
					</div>
				{/each}
				<div class="log-entry active">
					<span class="log-spinner"></span>
					<span class="log-message">
						{#if project.explorationLog.length === 0}
							Starting exploration...
						{/if}
					</span>
				</div>
			</div>
		</div>
	{:else if analysis}
		<div class="title-row">
			<div>
				<h2>{analysis.appName}</h2>
				<span class="subtitle">{analysis.appType}</span>
			</div>
			<div class="actions">
				<button class="ios-btn" onclick={reanalyze}>Re-analyze</button>
				<button
					class="ios-btn primary"
					onclick={handleGenerate}
					disabled={tests.generating}
				>
					{tests.generating ? "Generating..." : "Generate Test Plan"}
				</button>
			</div>
		</div>

		<div class="tech-row">
			{#each analysis.techStack as tech}
				<span class="tech-chip">{tech}</span>
			{/each}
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

		{#if analysis.routes.length > 0}
			<div class="section-label">Routes</div>
			<div class="inset-group">
				{#each analysis.routes as route}
					<div class="inset-row">
						<span class="route-path">{route.path}</span>
						<span class="route-desc">{route.description}</span>
						{#if route.requiresAuth}
							<span class="auth-badge">Auth</span>
						{/if}
					</div>
				{/each}
			</div>
		{/if}

		{#if analysis.userFlows.length > 0}
			<div class="section-label">User Flows</div>
			{#each analysis.userFlows as flow}
				<details class="flow-card">
					<summary class="flow-header">
						<span class="flow-name">{flow.name}</span>
						<span class="flow-desc">{flow.description}</span>
						<span class="chevron"></span>
					</summary>
					<div class="flow-body">
						<ol class="flow-steps">
							{#each flow.steps as step}
								<li>{step}</li>
							{/each}
						</ol>
						{#if flow.involvedRoutes.length > 0}
							<div class="flow-routes">
								Routes: {flow.involvedRoutes.join(", ")}
							</div>
						{/if}
					</div>
				</details>
			{/each}
		{/if}

		{#if analysis.forms.length > 0}
			<div class="section-label">Forms</div>
			<div class="inset-group">
				{#each analysis.forms as form}
					<div class="inset-row form-row">
						<div class="form-info">
							<span class="form-name">{form.name}</span>
							<span class="form-fields-count">{form.fields.length} fields</span>
						</div>
						<span class="form-action">{form.submitAction}</span>
					</div>
				{/each}
			</div>
		{/if}

		{#if analysis.apiEndpoints.length > 0}
			<div class="section-label">API Endpoints</div>
			<div class="inset-group">
				{#each analysis.apiEndpoints as endpoint}
					<div class="inset-row">
						<span class="method method-{endpoint.method.toLowerCase()}"
							>{endpoint.method}</span
						>
						<span class="endpoint-path">{endpoint.path}</span>
						<span class="endpoint-desc">{endpoint.description}</span>
					</div>
				{/each}
			</div>
		{/if}
	{:else}
		<div class="empty">
			<p>No analysis yet</p>
			<button class="ios-btn primary" onclick={() => navigate("dashboard")}
				>Go to Dashboard</button
			>
		</div>
	{/if}

	{#if project.error}
		<div class="error-card">
			<div class="error-title">Analysis Error</div>
			<div class="error-message">{project.error}</div>
			<button class="ios-btn" onclick={() => { project.error = null }}>Dismiss</button>
		</div>
	{/if}

	{#if tests.error}
		<div class="error-card">
			<div class="error-title">Test Plan Error</div>
			<div class="error-message">{tests.error}</div>
			<button class="ios-btn" onclick={() => { tests.error = null }}>Dismiss</button>
		</div>
	{/if}

	{#if tests.generating}
		<div class="streaming-section" style="margin-top: 24px">
			<div class="section-label">Generating Test Plan</div>
			<div class="generating-indicator">
				<span class="log-spinner"></span>
				<span>Generating test cases...</span>
			</div>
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
		align-items: flex-start;
		margin-bottom: 16px;
		gap: 16px;
	}

	h2 {
		font-size: 22px;
		font-weight: 600;
		color: #f5f5f7;
		margin: 0;
		letter-spacing: -0.02em;
	}

	.subtitle {
		font-size: 15px;
		color: rgba(255, 255, 255, 0.4);
	}

	.actions {
		display: flex;
		gap: 8px;
		flex-shrink: 0;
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

	.tech-row {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
		margin-bottom: 28px;
	}

	.tech-chip {
		background: rgba(94, 92, 230, 0.14);
		color: #bf5af2;
		padding: 4px 12px;
		border-radius: 100px;
		font-size: 13px;
		font-weight: 500;
	}

	.context-section {
		background: rgba(28, 28, 30, 0.6);
		border: 0.5px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		margin-bottom: 24px;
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

	.section-label {
		font-size: 13px;
		color: rgba(255, 255, 255, 0.4);
		text-transform: uppercase;
		letter-spacing: 0.02em;
		margin: 24px 0 8px;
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
		gap: 10px;
		padding: 11px 16px;
		border-bottom: 0.5px solid rgba(255, 255, 255, 0.06);
		font-size: 14px;
	}

	.inset-row:last-child {
		border-bottom: none;
	}

	.route-path {
		font-family: "SF Mono", ui-monospace, monospace;
		font-size: 13px;
		color: #0a84ff;
		min-width: 100px;
		flex-shrink: 0;
	}

	.route-desc {
		color: rgba(255, 255, 255, 0.5);
		flex: 1;
		font-size: 14px;
	}

	.auth-badge {
		font-size: 11px;
		font-weight: 600;
		color: #ff9f0a;
		background: rgba(255, 159, 10, 0.12);
		padding: 2px 8px;
		border-radius: 6px;
	}

	.flow-card {
		background: rgba(28, 28, 30, 0.6);
		border: 0.5px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		margin-bottom: 8px;
		overflow: hidden;
	}

	.flow-header {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 16px;
		cursor: pointer;
		list-style: none;
		font-size: 15px;
	}

	.flow-header::-webkit-details-marker {
		display: none;
	}

	.flow-name {
		color: #f5f5f7;
		font-weight: 500;
	}

	.flow-desc {
		color: rgba(255, 255, 255, 0.4);
		font-size: 14px;
		flex: 1;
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

	.flow-body {
		padding: 0 16px 14px;
	}

	.flow-steps {
		margin: 0;
		padding-left: 18px;
		font-size: 14px;
		color: rgba(255, 255, 255, 0.6);
		line-height: 1.6;
	}

	.flow-steps li {
		margin: 2px 0;
	}

	.flow-routes {
		font-size: 12px;
		font-family: "SF Mono", ui-monospace, monospace;
		color: rgba(255, 255, 255, 0.3);
		margin-top: 8px;
	}

	.form-row {
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
	}

	.form-info {
		display: flex;
		gap: 8px;
		align-items: baseline;
	}

	.form-name {
		color: #f5f5f7;
		font-weight: 500;
	}

	.form-fields-count {
		color: rgba(255, 255, 255, 0.35);
		font-size: 13px;
	}

	.form-action {
		font-size: 13px;
		color: rgba(255, 255, 255, 0.4);
	}

	.method {
		font-family: "SF Mono", ui-monospace, monospace;
		font-size: 11px;
		font-weight: 700;
		padding: 2px 7px;
		border-radius: 5px;
		min-width: 42px;
		text-align: center;
		flex-shrink: 0;
	}

	.method-get {
		background: rgba(48, 209, 88, 0.14);
		color: #30d158;
	}
	.method-post {
		background: rgba(10, 132, 255, 0.14);
		color: #0a84ff;
	}
	.method-put {
		background: rgba(255, 159, 10, 0.14);
		color: #ff9f0a;
	}
	.method-patch {
		background: rgba(255, 214, 10, 0.14);
		color: #ffd60a;
	}
	.method-delete {
		background: rgba(255, 69, 58, 0.14);
		color: #ff453a;
	}

	.endpoint-path {
		font-family: "SF Mono", ui-monospace, monospace;
		font-size: 13px;
		color: rgba(255, 255, 255, 0.7);
		min-width: 120px;
	}

	.endpoint-desc {
		color: rgba(255, 255, 255, 0.4);
		flex: 1;
		font-size: 13px;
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

	.error-card {
		background: rgba(255, 69, 58, 0.1);
		border: 0.5px solid rgba(255, 69, 58, 0.3);
		border-radius: 12px;
		padding: 14px 16px;
		margin-top: 16px;
	}

	.error-title {
		font-size: 14px;
		font-weight: 600;
		color: #ff453a;
		margin-bottom: 6px;
	}

	.error-message {
		font-size: 13px;
		font-family: "SF Mono", ui-monospace, monospace;
		color: rgba(255, 255, 255, 0.6);
		white-space: pre-wrap;
		word-break: break-all;
		max-height: 200px;
		overflow-y: auto;
		margin-bottom: 10px;
	}

	.streaming-section {
		margin-top: 8px;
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
	}

	.exploration-section {
		margin-top: 8px;
	}

	.exploration-log {
		background: rgba(28, 28, 30, 0.6);
		border: 0.5px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		padding: 8px 0;
		max-height: 400px;
		overflow-y: auto;
	}

	.log-entry {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 16px;
		font-size: 13px;
		font-family: "SF Mono", ui-monospace, monospace;
	}

	.log-entry.active {
		color: #0a84ff;
	}

	.log-step {
		color: rgba(255, 255, 255, 0.3);
		min-width: 48px;
		flex-shrink: 0;
		font-size: 11px;
		font-weight: 600;
		text-transform: uppercase;
	}

	.log-message {
		color: rgba(255, 255, 255, 0.6);
		word-break: break-all;
	}

	.log-entry.active .log-message {
		color: #0a84ff;
	}

	.log-entry.structuring {
		margin-top: 6px;
		padding-top: 8px;
		border-top: 0.5px solid rgba(255, 255, 255, 0.06);
	}

	.log-entry.structuring .log-message {
		color: #bf5af2;
		font-weight: 500;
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
		to {
			transform: rotate(360deg);
		}
	}
</style>
