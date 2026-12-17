# Notes for agents

- One file: `index.html`. Keep it dependency-free; no build step.
- Key consts: `EX` (exercises/stations), `TPL` (workouts UA/LA/UB/LB), `BASE` (starting loads), `BLOCK`.
- Prescription: strength = load × (1 + 0.025 × (reps + RIR)). RIR values: +1=-1, 0-1=0.5, 2-1=1.5.
- Schedule: queue UA→LA→UB→LB; never 3 training days in a row; Tue–Thu = work gym, else home.
- Check: extract the `<script>` and run `node --check`.
- Publish: republish `index.html` to artifact slug `82db8d23-80ff-4cab-a019-1c035e03d23f` (capabilities db, user, ui).
- Keep UI text short.
