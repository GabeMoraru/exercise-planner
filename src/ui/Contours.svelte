<!-- Curves share a normalized length so each stroke lands in sequence. -->
<svg class="contours" viewBox="0 0 400 320" preserveAspectRatio="none" aria-hidden="true">
  {#each {length: 24}, i (i)}
    <path
      style="--i:{i}"
      pathLength="1"
      d="M-15 {86 + 9 * i} C100 {-155 + 18 * i} 286 {428 - 18 * i} 420 {42 + 9 * i}"
    />
  {/each}
</svg>
