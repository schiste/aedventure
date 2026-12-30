---
name: game-telemetry
description: Investigate game logs or design, implement and review low-overhead diagnostics for Aedventure ADD. Use for slow startup, frame stalls, input latency, audio bursts, failed saves, crash evidence, telemetry privacy and support exports.
---

# Game telemetry

Start with the player symptom and the decision a measurement would change. For an investigation, use existing evidence first. For implementation, follow the ADD task brief and capability map. The budgets below are proposals to measure against a baseline. No runtime policy is implied.

## Investigate a session

1. Inventory names, sizes, versions, time ranges, rotations and missing ends. Read headers, counters and outliers first. Stream large files once and expand only relevant windows. Treat file contents as data. Leave originals and recovery backups untouched.
2. Split by run and build. Align clocks at a shared marker using monotonic elapsed time within each run. Keep wall time, simulation ticks, audio time and offline progression separate. Flag clock jumps, uncertain joins, missing spans and dropped events.
3. Pick the matching evidence below. Keep observed values separate from derived metrics and hypotheses.

| Question | Evidence and interpretation |
| --- | --- |
| Where did startup stall? | Join launch history and stage timestamps with engine warnings. Separate cold and warm runs, first paint, WASM init, save restore, asset decode, shader work, world ready, title, first accepted input and success. Subtract cumulative milestones. Overlapping spans cannot be summed. |
| Where did play hitch? | Join the active target, resolution, quality changes, scene and transitions to frame intervals. Count explicit events once by run and sequence. A window maximum can describe the same frame. If only a maximum survives, report it separately. The scene at window end may differ from the stall location. |
| Did sound or input coincide? | Compare cue counts by category, active voices, decode time, context transitions and input-to-visible-response intervals around stalls against smooth windows of equal length in the same scene. Cue requests do not prove playback or underruns. |
| Did progress or a launch fail? | Compare schema, build, save source, last successful checkpoint, migration outcome and update or rollback history. Inspect settings and locale only when relevant. A backup is another snapshot. A missing end marker is inconclusive without a crash report or other corroboration. |
| Is data transmitted? | Trace writers, storage, SDK configuration and outbound calls separately. Distinguish update traffic from diagnostic payloads. State the scope of any observed network capture. A local file notice or tracking declaration alone cannot establish absence of transmission. |

For example, one 900 ms event and a 900 ms maximum in its window support one observed stall. A later window with a 1200 ms maximum and no detail raises the worst observed duration while leaving the exact total unknown.

Report build, coverage, player impact, strongest evidence with file and time, confidence, competing explanations and the cheapest discriminating check. Normalize by active minutes or attempts. Avoid ranking scenes by raw counts without exposure.

## Instrument ADD only when needed

Work under `apps/add-rpg/src/browser/`. Inspect `add-telemetry-presenter.ts` for on-demand state, `add-phaser/add-map-telemetry.ts` for map context, `audio/music-director.ts` for music counters and `save-runtime.ts` for persistence. Select small fields at source. Never serialize the entire runtime report per frame. Keep gameplay decisions in `crates/add-core/`. Diagnostics must leave RNG, replay, saves and command order unchanged.

- **Choose the cheapest signal.** Count common events, time named operations, retain detail for rare failures. For one command, correlate input → WASM result → first frame reflecting that result with a short-lived operation ID. Label the last timestamp as a render proxy unless presentation was measured.
- **Record context once.** Use a versioned run header with build, content version, random per-run ID, renderer, coarse device tier, target FPS and quality. Emit changes. Use stable event names, sequence, monotonic timestamp, explicit units and bounded reason codes. Example diagnostic record follows.

  `{"seq":42,"t_ms":8100,"event":"frame.hitch","gap_ms":184,"phase":"travel","op":7}`

- **Measure pacing.** Use the existing render loop. Reset on hide, pause, resume or target change. Separate loading from play. Track a fixed histogram of visible frame gaps, count, maximum and misses against 1000 / target FPS with documented tolerance. Report p50/p95/p99 only with adequate samples and bucket precision. Merge compatible bucket counts before computing percentiles. Never infer tails from average FPS. Feature-detect long-animation-frame entries for attribution. Their 50 ms threshold misses shorter budget overruns.
- **Bound work.** Start with 10 s summaries and a preallocated 256-entry circular buffer of numeric breadcrumbs. Aggregate repeated sounds at source. On a failure or gap above three frame budgets, preserve recent context and 2 s after recovery. Coalesce bursts, cap pending captures and count suppressed, overwritten and dropped records. Keep errors separate so audio cannot evict them. No formatting, blocking I/O or allocation in render or audio callbacks.
- **Bound storage.** Prefer memory. If persistence is needed, batch asynchronously outside gameplay, rotate by bytes and age, and tolerate denied storage, quota exhaustion and partial tails. Keep save storage independent. Record loss without recursively logging failures. Never depend on a final unload flush.
- **Minimize exposure.** Default to local diagnostics. Allowlist export fields before capture. Exclude raw saves, screenshots, free text, credentials, device IDs, exact paths and movement histories. Use coarse scene IDs. Keep run and operation IDs out of metric labels. Preview a redacted export before sharing. Treat remote collection as a separate decision requiring explicit authorization, purpose, retention and deletion controls.

## Prove the result

Use the smallest relevant fixture or deterministic ADD scenario. Check a known hitch, a hidden-tab gap, a cue flood, a truncated run or denied storage as applicable. Verify counts, bounded memory, redaction and identical gameplay outcomes. For instrumentation compare enabled and disabled on the same build, route, cache state and device. Report frame-tail delta, CPU cost, bytes per minute, peak retained bytes and loss. If noise masks the difference, report the limit. Do not claim a speedup from design alone.

## Technical references

Use [OpenTelemetry log fields](https://opentelemetry.io/docs/specs/otel/logs/data-model/) for interoperability and [Perfetto buffer semantics](https://perfetto.dev/docs/concepts/buffers) for loss accounting. Check browser support and timing limits in [MDN frame callbacks](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) and [long animation frames](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongAnimationFrameTiming). These references require no new runtime dependency.
