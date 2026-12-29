# Playtest and release record

Copy one row per device and build. Use a clean profile, keep old saves in test slots and retain the last working Pages export. Start with the same weekly seed on both builds, select Void Juggernaut and Fateweaver, then repeat the same inputs. If the seed changes between builds, restart the comparison.

| Build / device / browser / GPU | Quality / controls / seed | Open to title / start to HUD | p50 / p95 / worst interval | Notes and verdict |
| --- | --- | --- | --- | --- |
| Android low-end, physical | touch, both landscape directions | pending | pending | verify heat, interruptions and offline reload |
| iOS browser and installed | touch, orientation lock denied | pending | pending | verify notch and portrait fallback |
| Desktop integrated GPU | physical gamepad | pending | pending | disconnect, reconnect and remapping |
| Four devices, two networks | guest and host, 30 minutes | pending | pending | record dropped frames, reconnect time and input delay |

Run the [browser suite](../scripts/README.md) against the candidate export. Supply PERF_REVISION with the served commit and SOAK_SECONDS=1800 for a sustained run. The timings include test automation overhead. HUD visibility approximates entry, not first input latency. Use the same browser, quality, resolution, GPU and test duration on both builds. Software GPU numbers are smoke tests only.

Check the first cast, a dense wave, an act change and a boss wind-up on the camera edge. Record memory after five returns to the title. Investigate sustained growth or a p95 slowdown above 10%. Block release on lost saves, stalled controls, unintended damage or failed solo launch. Restore the prior artifact and verify a clean boot, a version 2 backup import in an inactive slot and offline cache refresh before retrying.

## Latest development build

[Playtest results for bc78153](PLAYTEST.md) include both timing comparisons, the browser coverage and hardware checks still needed.
