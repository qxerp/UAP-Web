# Modifications Notice (Apache License 2.0, Section 4(b))

UAP-Web is a derivative work based on **Mingdao `pd-openweb` v5.2.3**
(`https://github.com/mingdaocom/pd-openweb`, commit `a6da95554`), licensed under
the Apache License, Version 2.0.

Major modifications made in UAP-Web include:

- Adapted frontend API layer, authentication, organization, worksheet, report,
  workflow, and collaboration flows to work natively with **UAP-Server** (Go).
- Added platform administration pages (`src/pages/qxerp-admin`) and community
  edition feature toggles (`hideSupos`, `hideIntegration`, `hideAppPackage`, `hideAI`).
- Removed proprietary/enterprise-only modules not included in UAP Community Edition
  (supOS integration, Data Integration / ETL, Application Package Import/Export/Backup/Upgrade,
  and AI Builder / Mingo / Chatbot), replacing entry points with minimal stubs.
- Restored the upstream Apache-2.0 `LICENSE` and retained `staticfiles/html/pd-openweb LICENSE.txt`.
