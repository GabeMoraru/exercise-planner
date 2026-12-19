<!-- Accepting an invite: who it is, what each of you will see, and Add. -->
<script lang="ts">
  import {acceptInvite, sharing} from '../../app/friends.svelte.ts';
  import {buzz, toast} from '../../lib/feedback.svelte.ts';
  import type {Invite} from '../../services/social.ts';
  import Icon from '../Icon.svelte';
  import {openFriends} from '../sheets/index.ts';

  let {code, invite}: {code: string; invite: Invite} = $props();
  let busy = $state(false);
  async function add() {
    busy = true;
    if (await acceptInvite(code, invite)) {
      buzz([20, 40, 30]);
      toast(`${invite.name} added`);
      openFriends();
    }
    busy = false;
  }
</script>

<div class="addFriend">
  <span class="avatar big" aria-hidden="true">{(invite.name[0] || '?').toUpperCase()}</span>
  <p class="guideLead">
    You and {invite.name} will see each other’s level, streak and workouts. Never weights or reps.
  </p>
  {#if !sharing()}<p class="note">This turns on sharing. You can turn it off any time.</p>{/if}
</div>
<button class="primary" id="acceptInvite" disabled={busy} onclick={add}>
  <Icon name="friends" />Add {invite.name}
</button>
