# JD Frag Engine 7.1

Released 21 December 2026 for Windows x64.

## Laptop FPS

Open **Performance Center > System care > Laptop FPS** and confirm. The switch replaces Refresh on this tab. Reopen the tab to refresh. The preference starts off and is saved with your app settings. Switching it on does not immediately change the emulator.

Back up your emulator configuration. Close BlueStacks or MSI App Player before pressing Play. Review the tuning changes. The preference applies across matching emulator instances.

| Laptop during tuning | Target |
| --- | --- |
| High hardware tier with dedicated graphics and no battery use reported | 1600 x 900 |
| Other hardware, battery use or Potato mode | 1280 x 720 |

The mode reduces only 1600 x 900, 1920 x 1080, 2560 x 1440 and 3840 x 2160 when above target. It skips missing, duplicated and unmatched dimension pairs. It disables automatic upscaling while enabled. Plugging in mid-game does not resize the game. Existing FPS caps and subscription rules still apply.

A softer picture can reduce GPU load. CPU-limited games may see little change. Compare average FPS and 1% lows in the same scene under the same power conditions. No measured FPS gain is claimed.

## Undo

Turn Laptop FPS off for normal automatic tuning. Use Restore settings to recover your saved backup. This can restore other settings too. No new Windows permissions are required.
