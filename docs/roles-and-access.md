# Roles & Access

"Roles" in ztnet are three separate mechanisms. They do not overlap, and only
the first one comes from the directory.

## 1. Instance profile (from LLDAP groups)

Set by `ZTNET_OIDC_GROUP_MAP` on every OAuth login
(`src/lib/oidcGroupProfiles.ts`), highest match wins
`ztnet_admin > ztnet_operator > ztnet_user`:

| Profile | ztnet role | User group | Network quota | Default groups |
|---|---|---|---|---|
| `ztnet_admin` | `ADMIN` | `ztnet_admin` | 50 | `ztnet_admin`, `app_admin` |
| `ztnet_operator` | `USER` | `ztnet_operator` | 20 | `ztnet_operator`, `platform-team`, `core-team`, `security-team`, `app-team` |
| `ztnet_user` | `USER` | `ztnet_user` | 5 | `ztnet_user`, `app_users`, `media_users` |

- `ADMIN` is instance-wide: manage all users, groups, controller settings.
- A login whose groups match nothing keeps the current profile, and the last
  remaining `ADMIN` is never demoted.
- `ztnet_operator` and `ztnet_user` are joinable from the onboarding portal;
  `ztnet_admin` (and `app_admin`) are a reviewed directory change, never a
  portal request.

## 2. Network and member authority (personal REST token)

Mint a token in **User Settings -> API Token** with type `PERSONAL`, then send
it as `x-ztnet-auth`. These endpoints are owner-scoped: the caller must own the
network.

| Action | Endpoint |
|---|---|
| Create a network | `POST /api/v1/network` `{"name": "..."}` |
| List members | `GET /api/v1/network/{nwid}/member` |
| Add / pre-authorize / approve a node | `POST /api/v1/network/{nwid}/member/{memberId}` `{"authorized": true, "name": "...", "description": "..."}` |
| Stash a member | `DELETE /api/v1/network/{nwid}/member/{memberId}` |
| Restore a stashed member | `POST .../member/{memberId}` `{"deleted": false}` |

`{memberId}` is the 10-hex ZeroTier node id. A node that joined but is not yet
authorized appears in the member list with `authorized: false`; approving it is
the same POST with `authorized: true`. A stashed member answers `409` until it
is restored.

## 3. Organization roles (shared networks)

For networks owned by an organization, membership and per-network roles live
in ztnet (`UserOrganizationRole`: `READ_ONLY`, `USER`, `MODERATOR`, `ADMIN`) and
are managed in the Organization UI, with `GET/POST
/api/v1/org/{orgid}/network/{nwid}/member/{memberId}` for members. They are
deliberately local: LLDAP drives only the instance profile above, so an
organization can grant a network role without a directory change, and losing a
directory group does not silently remove an organization's owners.
