# Design system

Scoped CSS: `src/components/actor/actor-pilot.css`. Warm paper, restrained evergreen accent, clear ink, quiet borders; dark equivalents and reduced-motion support. Page width 600px maximum; mobile padding 16–20px with safe-area bottom spacing. Main buttons are at least 52px high; top link and history disclosure provide 44px-or-larger targets. Status cards use 24px corners without score/risk decoration.

Shared implemented primitives: PageShell, TopBar, PrimaryButton, SecondaryButton, SectionHeader, StatusCard, InlineError, OfflineStatus, LoadingState, ActorSubmissionState. Existing connected question controls are retained; this is not a complete canonical questionnaire component library.

UI/UX Pro Max guidance informed restrained hierarchy, mobile targets, visible focus, semantic states and reduced motion. No external assets, dependency upgrades or global design-system replacement.
