<script lang="ts">
  import {closeSheet} from '../../app/sheet.svelte.ts';
  import {toast} from '../../lib/feedback.svelte.ts';
  import {gyms, saveCfg, store} from '../../model/store.svelte.ts';

  let {id}: {id: string} = $props();

  function remove() {
    store.cfg.gyms = gyms().filter((x) => x.id !== id);
    const first = gyms()[0].id;
    store.cfg.days?.forEach((x) => {
      if (x.g === id) x.g = first;
    });
    for (const d in store.cfg.gym) if (store.cfg.gym[d] === id) delete store.cfg.gym[d];
    saveCfg();
    closeSheet();
    toast('Gym removed');
  }
</script>

<p class="note">Its logged sets stay in your history.</p>
<button class="primary" id="rmYes" onclick={remove}>Remove gym</button>
