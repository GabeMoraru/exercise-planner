<!-- The exercise sheet's 3D demo: camera presets, guides toggle, rep clock and orbit. mountDemo runs it. -->
<script lang="ts">
  import Icon from '../Icon.svelte';
  import {demoLabels, mountDemo} from './form.ts';

  let {key}: {key: string} = $props();
  const labels = $derived(demoLabels(key));
</script>

{#key key}
  <section data-demo={key} class="studio" {@attach mountDemo}>
    <div class="dmTop">
      <div class="dmAngles" role="group" aria-label="Camera">
        <button class="dmMain" aria-pressed="true"><Icon name="homeView" size={16} /> Main</button>
        <button class="dmView" aria-pressed="false">{labels.view}</button>
      </div>
      <button class="dmGuides" aria-label="Movement guides" aria-pressed="true">
        <Icon name="guides" size={17} /> Guides
      </button>
    </div>
    <div class="dmStage">
      <!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role (focusable so arrow keys rotate it; it reads as one image) -->
      <canvas width="800" height="680" tabindex="0" role="img" aria-label={labels.canvas}></canvas>
    </div>
    <div class="repCycle" aria-hidden="true"><i></i></div>
    <div class="dmOrbit">
      <!-- mountDemo fills the label and icon to match the play state -->
      <button class="playback" data-k="playback" aria-label="Pause demonstration"></button><Icon
        name="orbit"
        size={18}
      /><span>Drag to rotate</span>
    </div>
    <div class="dmKey">
      <span class="dmTarget">{labels.target}</span>{#if labels.other}<span class="dmTarget dmOther">
          {labels.other}
        </span>{/if}<span class="dmAxis">{labels.axis}</span><span class="dmPath">{labels.path}</span>
    </div>
  </section>
{/key}
