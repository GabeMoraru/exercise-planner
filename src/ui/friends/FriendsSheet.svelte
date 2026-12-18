<!-- Friends: the share switch, your name, this week's board (you and your friends by XP this week), invites, cheers. -->
<script lang="ts">
  import {onMount} from 'svelte';
  import {
    cheers,
    checkCheers,
    friends,
    loadFriends,
    lookUpInvite,
    setShareName,
    setSharing,
    shareInvite,
    shareName,
    sharedProfile,
    sharing,
    weekXpOf,
  } from '../../app/friends.svelte.ts';
  import {buzz, toast} from '../../lib/feedback.svelte.ts';
  import {animate, EASE} from '../../lib/motion.ts';
  import Icon from '../Icon.svelte';
  import {pulse, reveal} from '../motion.ts';
  import Switch from '../parts/Switch.svelte';
  import {openAddFriend, openFriend} from '../sheets/index.ts';

  let busy = $state(false);
  let code = $state('');
  let typed = $state('');
  let codeBox = $state<HTMLElement>();

  onMount(() => {
    if (sharing()) {
      loadFriends();
      checkCheers();
    }
  });
  async function toggle() {
    busy = true;
    const on = !sharing();
    if ((await setSharing(on)) && on) {
      buzz(15);
      loadFriends();
    }
    busy = false;
  }
  // you and your friends, by XP this week
  const board = $derived(
    [{uid: '', name: shareName(), profile: sharedProfile(), me: true}, ...friends.list.map((f) => ({...f, me: false}))]
      .map((entry) => ({...entry, xp: entry.me ? (entry.profile?.weekXp ?? 0) : weekXpOf(entry.profile)}))
      .sort((a, b) => b.xp - a.xp || +b.me - +a.me),
  );
  async function invite() {
    busy = true;
    const made = await shareInvite();
    busy = false;
    if (!made) return;
    code = made;
    requestAnimationFrame(() =>
      animate(
        codeBox,
        [
          {transform: 'scale(.9)', opacity: 0},
          {transform: 'none', opacity: 1},
        ],
        {
          duration: 420,
          easing: EASE.spring,
        },
      ),
    );
  }
  async function add(event: SubmitEvent) {
    event.preventDefault();
    busy = true;
    const found = await lookUpInvite(typed);
    busy = false;
    if (!found.ok) {
      animate(document.getElementById('friendCode'), [
        {transform: 'translateX(-6px)'},
        {transform: 'translateX(6px)'},
        {transform: 'none'},
      ]);
      return toast(found.message);
    }
    openAddFriend(typed, found.invite);
  }
  const initial = (name: string) => (name.trim()[0] || '?').toUpperCase();
</script>

<Switch
  id="shareToggle"
  on={sharing()}
  disabled={busy}
  label="Share my progress"
  detail="Level, streak and workouts. Never weights or reps."
  onchange={toggle}
/>
{#if sharing()}
  <div class="friendsBody">
    <label class="shareName">
      Your name
      <input
        id="shareName"
        maxlength="24"
        autocomplete="off"
        value={shareName()}
        onchange={(e) => setShareName(e.currentTarget.value)}
      />
    </label>

    <h3 class="cueHead">This week</h3>
    <ol class="board" use:reveal>
      {#each board as entry, i (entry.uid)}
        {#snippet line()}
          <span class="rank">{i + 1}</span>
          <span class="avatar" aria-hidden="true">{initial(entry.name)}</span>
          <span class="name">
            {entry.name}{#if entry.me}<em> (you)</em>{/if}
            <small>
              {#if entry.profile}Level {entry.profile.level}{#if entry.profile.streak}
                  · {entry.profile.streak}-week streak{/if}{:else}Not sharing right now{/if}
            </small>
          </span>
          <b class="weekXp" use:pulse={entry.xp}>{entry.xp.toLocaleString()}<small>XP</small></b>
        {/snippet}
        <li>
          {#if entry.me}
            <div class="row friendRow me" data-friend="me">{@render line()}</div>
          {:else}
            <button class="row friendRow" data-friend={entry.uid} onclick={() => openFriend(entry.uid)}>
              {@render line()}
            </button>
          {/if}
        </li>
      {/each}
    </ol>
    {#if !friends.list.length}
      <p class="note">{friends.loading ? 'Loading friends…' : 'No friends yet. Invite one with a code.'}</p>
    {/if}

    <button class="primary" id="invite" disabled={busy} onclick={invite}><Icon name="plus" />Invite a friend</button>
    {#if code}
      <p class="inviteCode" bind:this={codeBox}>
        <span>Your code</span><b id="myCode">{code}</b><small>Works for 7 days</small>
      </p>
    {/if}
    <form class="addCode" onsubmit={add}>
      <input
        id="friendCode"
        placeholder="Friend’s code"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        maxlength="12"
        bind:value={typed}
      />
      <button class="round" id="addCode" aria-label="Add friend" disabled={busy || !typed.trim()}>
        <Icon name="right" />
      </button>
    </form>

    {#if cheers.list.length}
      <h3 class="cueHead">Cheers</h3>
      <ul class="cheerList" use:reveal>
        {#each cheers.list.slice(0, 6) as c (c.from + c.session)}
          <li><Icon name="heart" size={16} /><span><b>{c.name}</b> cheered your {c.label}</span></li>
        {/each}
      </ul>
    {/if}
  </div>
{/if}
