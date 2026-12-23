# platform/ztnet

Deployment for the ZeroTier control plane: the Whiteblossom **ZTNET** fork's
container image, the ZeroTier controller, and Postgres.

This repository is **chart only**. The ztnet application (Next.js source,
Prisma schema, tests) lives in the fork at `Deps/ztnet`:

- Forgejo: `code-dev.whiteblossom.net/platform/ztnet` (upstream mirror)
- GitHub fork: `github.com/malarinv/ztnet`
- Upstream: `github.com/sinamics/ztnet`

The image is built from the fork and pulled here as
`code-dev.whiteblossom.net/platform/ztnet:<sha>`; `chart/Chart.yaml`'s
`appVersion` names the deployed build.

## Layout

| Path | Purpose |
|---|---|
| `chart/` | Helm chart on `whiteblossom-base-chart`: ztnet app, ZeroTier controller, CNPG Postgres |
| `flux-values.yaml` | Environment overlay read by the Backstage repo-reconciler |
| `catalog-info.yaml` | Backstage component: OIDC client, joinable groups, secrets |
| `docs/` | TechDocs (overview, directory groups and roles) |
| `skills/ztnet-dev/` | Developer skill for agents working on the fork or this chart |
