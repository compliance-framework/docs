---
title: Release notes
sidebar_position: 90
---

# Release notes for the 2.15 line

## v2.15.3 (2026-12-02)

### Fixed

- Patch OS packages in the UI image's `nginx:stable-alpine` base, CVE-2026-4738, CVE-2026-11979, CVE-2026-107493, CVE-2026-107496 and more ([#396](https://github.com/compliance-framework/ui/pull/396), [#407](https://github.com/compliance-framework/ui/pull/407), [#410](https://github.com/compliance-framework/ui/pull/410), [#414](https://github.com/compliance-framework/ui/pull/414), [#418](https://github.com/compliance-framework/ui/pull/418))
- Re-run `apk upgrade` in the UI image build when Alpine publishes fixes, so the image carries the OpenSSL fixes for CVE-2026-107494 and three more ([#439](https://github.com/compliance-framework/ui/pull/439))


## v2.15.2 (2026-11-07)

### Fixed

- Keep the demo feedback dialog narrower than the screen ([#387](https://github.com/compliance-framework/ui/pull/387))
- Patch OS packages in the UI image's `nginx:stable-alpine` base, CVE-2026-4738 ([#393](https://github.com/compliance-framework/ui/pull/393))


## v2.15.1 (2026-11-06)

### Fixed

- Read an assessment result's `import-ap` under its camelCased key ([#353](https://github.com/compliance-framework/ui/pull/353))
- Show control evidence whose labels are null ([#352](https://github.com/compliance-framework/ui/pull/352))
- Stop the SSP characteristics editor from wiping the information types ([#351](https://github.com/compliance-framework/ui/pull/351))


## v2.15.0 (2026-11-06)

### Highlights

- User management shows errors from the API in a consistent way, through reusable error handling ([#141](https://github.com/compliance-framework/ui/pull/141)).

### Added

- Add reusable error handling and use it in the user management screens ([#141](https://github.com/compliance-framework/ui/pull/141))

### Fixed

- Patch OS packages in the UI image's `nginx:stable-alpine` base, CVE-2026-107928, CVE-2026-107929, CVE-2026-111497, CVE-2026-113351 and 23 more ([#388](https://github.com/compliance-framework/ui/pull/388))
