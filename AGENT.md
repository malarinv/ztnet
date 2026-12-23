# Agent Instructions — platform/ztnet

This repository is a **fork** of sinamics/ztnet kept in sync by forklift. Everything between the two markers below is generated from `.forklift/registry.yaml`: edit the registry and re-run `forklift render` rather than editing the block. Prose outside the markers is hand-maintained and preserved byte-for-byte.

<!-- GENERATED:FORKLIFT_START -->
<!-- Do not edit this block: `forklift render` regenerates it. The tables come from .forklift/registry.yaml; the situation playbook comes from templates/situations.yaml. -->
## Fork Identity & Remotes
- **Fork remote/branch**: `origin/development`
- **Upstream remote/branch**: `upstream/main`
- **Expected fork commits**: `3`

## Fork-Owned Features
These are the paths this fork owns; prefer ours when they conflict with upstream, and register any new fork-owned path in `.forklift/registry.yaml` before relying on it.

| Feature | Description | Owned Paths |
| --- | --- | --- |
| OIDC directory profiles | Maps the IdP's 'groups' claim (id_token first, userinfo fallback) onto ztnet's three profiles via ZTNET_OIDC_GROUP_MAP, and applies the profile (role + UserGroup) on every OAuth callback while never demoting the last admin. Seeds the ztnet_admin/ztnet_operator/ztnet_user groups. | `src/lib/oidcGroupProfiles.ts`<br>`src/lib/auth.ts`<br>`prisma/seeds/user-groups.ts`<br>`prisma/seed.ts`<br>`.env.example`<br>`docs/docs/Installation/options.md` |
| Platform deployment | Whiteblossom Helm chart (ztnet app, ZeroTier controller, CNPG Postgres), catalog entry, flux values, TechDocs and the ztnet-dev skill. | `chart`<br>`catalog-info.yaml`<br>`flux-values.yaml`<br>`mkdocs.yml`<br>`docs/index.md`<br>`docs/roles-and-access.md`<br>`skills`<br>`.forgejo`<br>`AGENTS.md` |

## Verification Commands
- **Typecheck**: `npx tsc --noEmit`
- **Test**: `npm run test`
- **Lint**: `npm run lint`

## Divergences & Intentional Removals
**Divergences (upstream-owned, take upstream):**

None registered.

**Intentional removals (deleted on purpose):**

None registered.

## Fork Maintenance Situations
The person asking for work on this fork describes **what they want**, not how the harness works. Match their request to a situation below, read that procedure, and follow it. Never ask them which command to run, which registry field to fill, or which files a feature owns — that is the procedure's work, not theirs.

| They say something like | What you do | Where the procedure is |
| --- | --- | --- |
| "set this fork up", "make this repo fork-aware", "we are forking this project" | draft the registry, install the harness, and hand back the worklist of what still needs claiming | the `forklift-init` skill |
| "I just added a feature", "make sure my new code survives the next sync" | register the feature so the next rebase cannot drop it | the `forklift-maintain` skill, § *Register a feature* |
| "sync with upstream", "pull in upstream's changes", "rebase onto upstream" | size the conflict surface, rebase, resolve, gate, and push | the `sync-upstream` skill |
| "is the fork healthy", "what drifted", "does the registration still match the code" | audit the registration against the tree and report the findings | the `forklift-doctor` skill |
| "the rebase went wrong", "features got dropped", "the history is too tangled to rebase" | triage the history and rebuild it topically | the `forklift-maintain` skill, § *Rebuilding the history* |
<!-- GENERATED:FORKLIFT_END -->

## Repository Specific Notes

