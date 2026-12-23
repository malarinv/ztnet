---
name: ztnet-dev
description: Use for ZTNET (Whiteblossom ZeroTier control plane) work - OIDC group profiles, ZeroTier controller, network/member REST API, chart, or deployment.
---

# ztnet-dev

Fork of `sinamics/ztnet` (upstream remote `upstream`) checked out here at
`Deps/ztnet`. The platform deployment (Helm chart, catalog entry, Flux values)
lives in `platform/ztnet` and consumes this fork's image
`code-dev.whiteblossom.net/platform/ztnet:<sha>`.
Stack: Next.js pages router, tRPC + `/api/v1` REST, Prisma, better-auth, biome, Jest.

## Where things are

| Concern | Location |
|---|---|
| OIDC group → profile mapping | `src/lib/oidcGroupProfiles.ts` |
| Applied per OAuth login | `src/lib/auth.ts` → `applyOidcProfile` from `onSessionCreated` |
| OAuth client config | `src/lib/auth.ts` → `buildGenericOAuthPlugin` |
| Profile user groups (seed) | `prisma/seeds/user-groups.ts` |
| Network/member REST API | `src/pages/api/v1/network/`, `.../[id]/member/[memberId]/` |
| Platform deployment (separate repo) | `platform/ztnet`: `chart/`, `flux-values.yaml`, `catalog-info.yaml` |

## Rules

- Access checks: every network-id route calls `checkNetworkAccess`
  (`src/utils/networkAccess.ts`); org routes use `checkUserOrganizationRole`
  (`src/utils/role.ts`) and wrap handlers in `SecuredPrivateApiRoute` /
  `SecuredOrganizationApiRoute`.
- `role` and `userGroupId` are `input: false`; only Prisma writes can set them.
- Tests: `npm run test` with dummy `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`.
- Before a PR: `npm run lint`, `npm run format`, `npm run test`, `npm run build`.

## Gotchas

- The REST `network`/`member` endpoints are owner-scoped; roles beyond
  authorized/name/description live in the *organization* API.
- Authelia's `confidential-web` client uses `client_secret_basic`; better-auth
  defaults to posting the secret, so `tokenEndpointAuth` is explicit.
- The chart's ZeroTier controller keeps its identity in the StatefulSet PVC;
  never delete it casually - every network is keyed on that address.
