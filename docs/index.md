# ztnet

Fork of [sinamics/ztnet](https://github.com/sinamics/ztnet): the web UI for a
self-hosted ZeroTier controller, extended with OIDC directory profiles.

## Overview

- Sign-in is Authelia OIDC only (`OAUTH_EXCLUSIVE_LOGIN=true`).
- The `groups` claim from LLDAP decides the user's ztnet profile
  (`ztnet_admin`, `ztnet_operator`, `ztnet_user`) on every login.
- Users create networks, add nodes and approve members through ztnet's REST
  API with a personal token; see [roles-and-access.md](roles-and-access.md).
- The deployment runs the ZeroTier controller (`zerotier-one`) beside the app,
  with Postgres on CloudNativePG.

## Getting Started

The chart lives in `chart/`, values in `chart/values.yaml` and the
environment overlay in `flux-values.yaml`. Build and test instructions are in
the repository `AGENTS.md`.
