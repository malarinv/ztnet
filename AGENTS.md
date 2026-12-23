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

These are requirements, not suggestions. A pull request that breaks one of them will not be merged. If a rule seems to block a legitimate change, say so in the pull request instead of working around it.

### Scope

- MUST keep a pull request to one topic. No unrelated refactoring, renaming, reformatting or dependency changes.
- MUST NOT add, remove or upgrade a dependency unless the change requires it, and then say why in the description.
- MUST NOT change files you were not asked to change in order to make a check pass. That includes CI workflows, `biome.json`, `tsconfig.json` and the Jest configs.
- MUST NOT guess. Read the code you are changing and the code that calls it before editing.

### Access control

- MUST call `checkNetworkAccess` from `src/utils/networkAccess.ts` in every procedure or route that takes a network id, before any read or write.
- MUST use `checkNetworkConfigAccess` for changes to routes, DNS, IP assignment and flow rules.
- MUST call `checkUserOrganizationRole` from `src/utils/role.ts` in organization scoped code, with the lowest role that should be allowed.
- MUST wrap REST routes in `SecuredPrivateApiRoute` or `SecuredOrganizationApiRoute` from `src/utils/apiRouteAuth.ts`.
- MUST use `adminRoleProtectedRoute` for anything only the instance admin may do. A check in the UI is not access control.
- MUST NOT treat an id from the client as proof of ownership. `network_members.nodeid`, invitation ids and similar keys are global. Tie them to the network or organization the caller was checked against, in the same query.
- MUST check access before logging or writing. A rejected request leaves no trace in the database or the activity log.

### Data that must not leave the server

- MUST NOT return a full `User` row from any procedure or route. Select the fields you need, or use `ORG_MEMBER_FIELDS` and `USER_SECRET_FIELDS` from `src/server/api/userFields.ts`.
- MUST send member rows through `serializeMemberRow` in `src/server/api/services/memberService.ts` before they reach a client.
- MUST NOT put secrets, tokens or password hashes in responses, error messages or logs.
- MUST NOT commit secrets or `.env` files.

### Outbound requests, limits and live updates

- MUST pass every URL a user can type in (webhooks, the ZeroTier Central URL) through `src/utils/ssrfGuard.ts` before the server requests it.
- MUST rate limit public endpoints with `src/utils/rateLimit.ts`. The call is `limiter.check(req, res, limit, token)` and counts per client.
- MUST emit Socket.IO events to rooms, never to every socket. See `src/utils/socketChannels.ts` and `src/server/sync`.

### Database

- MUST add a migration in `prisma/migrations`, named `<timestamp>_<description>`, for every schema change.
- MUST keep migrations additive and safe on existing data. New columns need a default or must be nullable.
- MUST NOT edit or delete a migration that is already on `main`.
- MUST NOT drop or rewrite a column in the same release that stops using it. A downgrade has to keep working.

### Tests

- MUST add or update tests for every behaviour change.
- MUST include a test for the rejected case when the change is about access.
- MUST NOT delete, skip or weaken a test to make it pass. If a test is wrong, fix it and explain why in the description.
- MUST NOT add `any`, `@ts-ignore`, `@ts-expect-error` or `biome-ignore` to get a change past the type checker or linter. Existing ones are not a licence to add more.

### Translations and docs

- MUST add new UI text to `src/locales/en/common.json` and to every other language folder with the same keys.
- MUST NOT hard code user facing text in components.
- MUST update the OpenAPI source under `docs/docs/Rest Api` when a REST route changes, so the documented schema matches the response.
- MUST document new environment variables in `docs/docs/Installation/options.md` and `.env.example`.

### Before opening a pull request

- MUST run lint, format, tests and build locally, and all four MUST pass.
- MUST branch from `main` and open the pull request against `main`.
- MUST write a short description: what changed and why. No generated summaries of the diff.
- MUST NOT report a security problem in a public issue or pull request. Use a private report under the repository's Security tab.

## Style

- Follow the patterns of the surrounding code. Biome decides formatting: tabs, 90 character lines.
- Import from `src` with the `~/` alias.
- Prefer one shared helper over copies of the same check or serializer.
- Comments explain why, not what.

## Fork-specific: deployment

This is the Whiteblossom fork of ZTNET. Beyond the upstream rules above:

- This repo is the ztnet application only. The platform deployment (Helm
  chart, catalog entry, Flux values) lives in the separate `platform/ztnet`
  repository, which runs this image. Read `skills/ztnet-dev/SKILL.md` and
  `docs/roles-and-access.md` first.
- Authentication is Authelia OIDC only. Group-to-profile mapping is
  `src/lib/oidcGroupProfiles.ts`, applied from the OAuth callback in
  `src/lib/auth.ts` (`onSessionCreated`). Do not add a second mapping elsewhere.
- `npm run test` needs dummy env values:
  `DATABASE_URL=postgresql://u:p@localhost:5432/db NEXTAUTH_URL=http://localhost:3000 NEXTAUTH_SECRET=dummy`.
- The platform's own groups/annotations (joinable groups, OIDC profile) are in
  `catalog-info.yaml`; admin groups are changed by a reviewed directory PR, never
  from the app.

### Application (fork-owned)

- The deployed image is the fork's multi-arch build (this repo); pin it
  through `chart/Chart.yaml` `appVersion`, never `image.tag` (policy denies a
  non-empty tag for platform images).
- The controller keeps ZeroTier identity in its StatefulSet PVC: never delete
  that volume, every network is keyed on its address.
- Directory groups are changed by a reviewed PR to the directory config in
  snowbud, never from the app; `ztnet_admin` is not joinable.
- Keep the tree small: no application source, no generated artifacts, so
  compliance scans have little to report.
