<script lang="ts">
  import {EQ} from '../../model/data.ts';

  // a gym's equipment as checkboxes (form field "eq"), grouped like the setup screen
  let {checked}: {checked: string[]} = $props();
</script>

{#each EQ as [heading, items] (heading)}
  <h3 class="cueHead">{heading}</h3>
  <div class="checks">
    {#each Object.entries(items) as [id, label] (id)}
      <label><input type="checkbox" name="eq" value={id} checked={checked.includes(id)} />{label}</label>
    {/each}
  </div>
{/each}
