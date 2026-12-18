# Forma mobile UX audit

December 17, 2026

The primary test was whether a lifter could configure a gym, find the next workout, check form, record a set and resume training on a small phone.

| Area             | Finding                                                                                                                                                | Change                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Workout logging  | A timer below the workout could be offscreen. A floating version covered Log set on a 320 × 568 phone.                                                 | The mobile workout scrolls above a dedicated timer area. The progress strip fills with each logged set.                   |
| Equipment        | New gyms assumed full equipment. A gym with no matching exercises could lead to an empty logger.                                                       | Setup explains the default, offers bulk selection and provides a way back to equipment settings from an empty plan.       |
| Schedule         | Large calendar cells pushed weekday settings down on desktop. Routine recovery days looked like explicit cancellations. Redrawing the week lost focus. | Show calendar and weekdays together on wide screens. Distinguish recovery, open and off dates. Restore focus after edits. |
| Exercise library | Finding a movement required knowing a search term or scrolling the list.                                                                               | Combine a muscle filter with search, a result count and a single reset action.                                            |
| Demonstrations   | The full player looped even under reduced motion.                                                                                                      | Start paused under reduced motion. Provide playback controls and retain camera, guide and rotation controls.              |
| Navigation       | A horizontal page transition briefly widened the document on phones.                                                                                   | Reveal content inside the viewport. Preserve the sliding tab marker and suppress animation under reduced motion.          |
| First visit      | Only one movement could be sampled.                                                                                                                    | Swipe or use the arrows to compare three demonstrations. Keep setup visible on short phones.                              |

## Verification

- Chromium and WebKit viewport checks at 320, 375, 390, 768 and 1280 CSS pixels covered setup, schedule, library, exercise details, logging and rest.
- Run `node test/mobile.js` with Playwright and Chromium for the repeatable 320 × 568 and 390 × 844 touch flows. These check overflow during navigation, timer controls, equipment toggles, search reset and session resumption.
- Run `npm test` for player, equipment, planning and motion regressions.
- Browser emulation does not verify physical-device keyboard behavior, screen readers, haptics or live Claude synchronization.
