# ztnet fork

Fork of [sinamics/ztnet](https://github.com/sinamics/ztnet) for the Whiteblossom
platform's ZeroTier control plane.

## Remotes

| Remote | URL | Role |
|---|---|---|
| `origin` | `code-dev.whiteblossom.net/platform/ztnet` | Forgejo working repo (PRs, CI) |
| `fork` | `github.com/malarinv/ztnet` | GitHub mirror of the fork |
| `upstream` | `github.com/sinamics/ztnet` | Upstream project |

## Sync

Last upstream sync point: `867293ec` (upstream `main`).

Fork commits on `development` (see `.forklift/registry.yaml` `features`):

- OIDC directory profiles (`src/lib/oidcGroupProfiles.ts`, `src/lib/auth.ts`, seeds).
- Platform deployment (`chart/`, `catalog-info.yaml`, `flux-values.yaml`, docs, skill).

Sync with `git rebase upstream/main` on `development`, then push to `origin`
and `fork`.
