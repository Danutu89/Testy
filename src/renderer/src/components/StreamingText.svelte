<script lang="ts">
  let { text = '', loading = false }: { text: string; loading?: boolean } = $props()
</script>

<div class="streaming-text">
  <pre>{text}{#if loading}<span class="cursor"></span>{/if}</pre>
</div>

<style>
  .streaming-text {
    font-family: 'SF Mono', ui-monospace, 'Menlo', monospace;
    font-size: 12px;
    line-height: 1.7;
    color: rgba(255, 255, 255, 0.7);
    background: rgba(28, 28, 30, 0.6);
    border: 0.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    padding: 16px;
    overflow: auto;
    max-height: 400px;
  }

  pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .cursor {
    display: inline-block;
    width: 2px;
    height: 14px;
    background: #0a84ff;
    margin-left: 1px;
    vertical-align: text-bottom;
    animation: blink 1s step-end infinite;
  }

  @keyframes blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }
</style>
