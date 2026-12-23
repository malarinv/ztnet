# AGENTS.md

Guidance for agents working in `platform/ztnet`.

This repository is **chart only**: it holds the Helm chart, the Backstage
catalog entry, Flux values and TechDocs for the ZeroTier control plane. The
ztnet application source (Next.js, Prisma, tests) lives in the fork checked
out at `Deps/ztnet` (Forgejo `platform/ztnet`, GitHub mirror
`github.com/malarinv/ztnet`, upstream `github.com/sinamics/ztnet`). Do not add
application source here; change it in the fork.

## Stack

- Helm chart on `whiteblossom-base-chart` (`chart/`)
- ZeroTier controller (`zerotier-one`) and CloudNativePG Postgres as chart templates
- Backstage catalog entry (`catalog.yml`) driving OIDC, joinable groups and secrets
- MkDocs TechDocs in `docs/`

## Checks before a pull request

```bash
helm lint chart/
helm template ztnet chart/ --values chart/values.yaml --values flux-values.yaml | kubeconform -strict -summary
conftest test catalog-info.yaml chart/Chart.yaml chart/values.yaml .forgejo/workflows/*.yaml \
  --policy ../security-pipeline/policy --data /tmp/target_data.json
```

`/tmp/target_data.json` is `{"target_repo": "platform/ztnet", "repo_name": "ztnet"}`.
`helm dependency build chart/` needs a registry login (the base chart repo is
private); a vendored `chart/charts/whiteblossom-base-chart` is enough for local
rendering.

## Rules

- The deployed image is the fork's multi-arch build from `Deps/ztnet`; pin it
  through `chart/Chart.yaml` `appVersion`, never `image.tag` (policy denies a
  non-empty tag for platform images).
- The controller keeps ZeroTier identity in its StatefulSet PVC: never delete
  that volume, every network is keyed on its address.
- Directory groups are changed by a reviewed PR to the directory config in
  snowbud, never from the app; `ztnet_admin` is not joinable.
- Keep the tree small: no application source, no generated artifacts, so
  compliance scans have little to report.
