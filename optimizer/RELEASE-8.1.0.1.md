# JD Frag Engine 8.1.0.1

27 December 2026, Windows x64. A fix release on top of 8.1.

## Fixed

- **Slow "Hyper-V mode" is found reliably.** When Windows' hypervisor runs, MSI App Player / BlueStacks switches to a slower mode and frames can come late. JD now checks Windows itself, not only the emulator's last start. It warns at start and when you press Play.
- **No more false "already done".** When Memory Integrity or virtualization-based security (VBS) keeps the hypervisor on, JD now says which one. These are Windows security features: JD never changes them.
- JD no longer shows the Hyper-V pop-up when the problem is already gone after a restart.
- Match history records which mode the emulator used, and FPS cap advice only uses matches in the same mode. Older matches have no mode saved, so the advice starts again after three new matches.

## Limits

No FPS gain is promised. On a PC that is not in Hyper-V mode, this version plays the same as 8.1.
