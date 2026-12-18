<script lang="ts">
  import {fmtL} from '../../lib/format.ts';
  import {rirLabel} from '../../model/data.ts';
  import {slotAt} from '../../model/plan.svelte.ts';
  import {exAt, exHistory, prescribe} from '../../model/select.svelte.ts';
  import type {Session} from '../../model/types.ts';
  import Cues from '../demo/Cues.svelte';
  import DemoPlayer from '../demo/DemoPlayer.svelte';
  import {setName} from '../setName.ts';
  import HistBox from './HistBox.svelte';
  import SetupRow from './SetupRow.svelte';

  // a slot's set targets, history at this gym, machine setup and form
  let {session, index, onsetup}: {session: Session; index: number; onsetup: () => void} = $props();
  const slot = $derived(slotAt(session, index));
  const ex = $derived(exAt(session, index));
  const station = $derived(ex + '@' + session.gym);
</script>

{#each {length: slot.sets}, k (k)}
  {@const entry = session.log[session.tpl + ':' + index]?.[k]}
  {@const p = entry || prescribe(session, index, k)}
  <div class="target">
    <strong>{setName(slot, k)}{entry ? ' ✓' : ''}</strong><b>
      {p.load == null ? 'Choose load' : fmtL(p.load) + ' lb'} × {p.reps} · {rirLabel(p.rir)} RIR
    </b>
  </div>
{/each}
<HistBox history={exHistory(station).slice().reverse()} />
<SetupRow {station} onclick={onsetup} />
{#key ex}<DemoPlayer key={ex} />{/key}
<Cues {ex} />
