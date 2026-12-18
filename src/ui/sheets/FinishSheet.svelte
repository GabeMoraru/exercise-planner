<script lang="ts">
  let {count, total, onconfirm}: {count: number; total: number; onconfirm: () => void} = $props();
</script>

<p class="note">{count} of {total} sets logged. Unlogged sets will be skipped.</p>
<button class="primary" id="confirmFinish" onclick={onconfirm}>Finish session</button>
