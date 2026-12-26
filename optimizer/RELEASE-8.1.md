# JD Frag Engine 8.1

Released 26 December 2026 for Windows x64. Includes everything from the local 8.0 build and the 7.2 Stability mode.

## New

- **End helper tasks while I play.** Asked once when you press Play, off until you say yes. Small background helpers (Widgets, phone link, update checkers) are ended when the game opens. Desktop helpers open again when the boost stops, also after a crash. Windows starts its own helpers when it needs them. Programs with an open window are only asked to close, never forced. Windows itself, the emulator, games, recorders and Discord are never ended. Tray icon: switch it off, or choose which tasks to end.
- **Steady Wi-Fi.** While you play, JD asks the Wi-Fi driver to stop looking for other networks and to use its low-delay mode. With a weak signal (under 40%) searching stays on, so Windows can still find something better.
- **Best access point.** When Play starts the emulator, JD looks for a clearly stronger access point of the network you are already on and moves to it. It never joins a different network, and never does this during a match. Needs Windows' location permission for Wi-Fi details.
- **Performance Center** from 8.0: pre-match check, frame pacing, resolution limits, safer Extreme mode on battery or heat.
- App Sleep also slows VS Code, Copilot, Phone Link and Edge web views while the game is in front.

## Fixed

- Extreme mode backing off no longer moves the emulator to slow CPU cores.
- Two JD windows open at once no longer crash the app.
- A restarted game picture or a stray frame no longer throws away the FPS result of the whole session.
- The emulator resolution written is always the one shown in the preview.

## Limits

No FPS gain is claimed: results depend on the PC. Compare 1% lows over a few similar sessions. A weak Wi-Fi signal still needs a closer router or a cable.
