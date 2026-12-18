<script lang="ts">
  import {goTo} from '../../app/navigation.ts';
  import {timeline} from '../../model/plan.svelte.ts';
  import {plan} from '../../model/schedule.svelte.ts';
  import type {DateKey} from '../../model/types.ts';
  import Icon from '../Icon.svelte';
  import Calendar from '../parts/Calendar.svelte';
  import Timeline from '../parts/Timeline.svelte';
  import UsualWeek from '../parts/UsualWeek.svelte';

  const planned = $derived(plan(70));
  const entries = $derived(timeline());
  const dead = $derived((d: DateKey) => entries.some((x) => x.dead && d >= x.dead[0] && d <= x.dead[1]));
</script>

<div class="heading">
  <h1>Schedule</h1>
  <button class="text" id="gd" onclick={() => goTo('setup')}><Icon name="gear" size={16} />Gyms</button>
</div>
<div class="calendarLayout">
  <Calendar {planned} {dead} />
  <UsualWeek />
</div>
<button class="primary" id="viewPlan" onclick={() => goTo('today')}>View workout <Icon name="arrow" /></button>
<section>
  <div class="heading"><h2>Training plan</h2></div>
  <Timeline {entries} />
</section>
