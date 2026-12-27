# 0002 Stage is worked out from dates

Status: accepted, updated 26 Dec 2026.
Decision: the stage (Announced, Open, Live, Over) is computed at build time. Open follows the Unstop link in `edition.json`; Live and Over follow the fest dates, India time. A daily rebuild flips them. `stageOverride` forces a stage. The countdown is the only client-side date logic.
Why: automatic by default, with one line to override.
