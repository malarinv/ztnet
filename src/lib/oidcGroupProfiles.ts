import { decodeJwt } from "jose";

/**
 * Maps the IdP's directory groups onto ztnet's three access profiles.
 *
 * ztnet ships a single `UserGroup` (quota/access level) and a global `Role`
 * (USER/ADMIN), and its OAuth callback only ever copies name/email/picture.
 * This module resolves which profile an OIDC login should get from the
 * `groups` claim, so the directory - not a ztnet admin clicking around - is
 * the source of truth for who is an operator or an admin.
 */

export type ZtnetProfileName = "ztnet_admin" | "ztnet_operator" | "ztnet_user";

/** Highest authority first; `resolveProfile` takes the first match. */
export const PROFILE_PRECEDENCE: ZtnetProfileName[] = [
	"ztnet_admin",
	"ztnet_operator",
	"ztnet_user",
];

/**
 * Default `ZTNET_OIDC_GROUP_MAP`: profile name -> LLDAP groups that grant it.
 * The profile-named groups are included so a user who joins `ztnet_operator`
 * through the onboarding portal actually gets the operator profile.
 */
export const DEFAULT_PROFILE_MAP: Record<ZtnetProfileName, string[]> = {
	ztnet_admin: ["ztnet_admin", "app_admin"],
	ztnet_operator: [
		"ztnet_operator",
		"platform-team",
		"core-team",
		"security-team",
		"app-team",
	],
	ztnet_user: ["ztnet_user", "app_users", "media_users"],
};

const isProfileName = (value: string): value is ZtnetProfileName =>
	(PROFILE_PRECEDENCE as string[]).includes(value);

/**
 * Parses `ZTNET_OIDC_GROUP_MAP` and inverts it to group -> profile.
 *
 * Malformed JSON falls back to the default map instead of failing the login:
 * a typo in a deployment value must not lock every user out. Unknown profile
 * names and empty group tokens are dropped.
 */
export function parseProfileMap(
	raw: string | undefined = process.env.ZTNET_OIDC_GROUP_MAP,
): Record<string, ZtnetProfileName> {
	const source = raw?.trim();
	let parsed: unknown = DEFAULT_PROFILE_MAP;

	if (source) {
		try {
			parsed = JSON.parse(source);
		} catch {
			console.warn("oidc-profile: invalid ZTNET_OIDC_GROUP_MAP, ignoring");
			parsed = DEFAULT_PROFILE_MAP;
		}
	}

	const inverted: Record<string, ZtnetProfileName> = {};
	if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
		return inverted;
	}

	for (const [profile, groups] of Object.entries(parsed as Record<string, unknown>)) {
		if (!isProfileName(profile) || !Array.isArray(groups)) continue;
		for (const group of groups) {
			if (typeof group !== "string") continue;
			const name = group.trim();
			if (!name) continue;
			// A group listed under two profiles keeps the stronger one.
			const existing = inverted[name];
			if (
				existing &&
				PROFILE_PRECEDENCE.indexOf(existing) <= PROFILE_PRECEDENCE.indexOf(profile)
			) {
				continue;
			}
			inverted[name] = profile;
		}
	}
	return inverted;
}

/** Highest profile granted by `groups`, or null when nothing matches. */
export function resolveProfile(
	groups: string[],
	profileMap: Record<string, ZtnetProfileName> = parseProfileMap(),
): ZtnetProfileName | null {
	const granted = new Set<ZtnetProfileName>();
	for (const group of groups) {
		const profile = profileMap[group.trim()];
		if (profile) granted.add(profile);
	}
	return PROFILE_PRECEDENCE.find((profile) => granted.has(profile)) ?? null;
}

/**
 * Reads `groups` from a claim set or userinfo body. Authelia emits an array;
 * some IdPs emit a single space- or comma-separated string.
 */
export function extractGroups(payload: Record<string, unknown>): string[] {
	const raw = payload.groups ?? payload.group ?? payload.roles;
	if (Array.isArray(raw)) {
		return raw
			.filter((g): g is string => typeof g === "string")
			.map((g) => g.trim())
			.filter(Boolean);
	}
	if (typeof raw === "string") {
		return raw
			.split(/[\s,]+/)
			.map((g) => g.trim())
			.filter(Boolean);
	}
	return [];
}

type AccountTokens = {
	idToken?: string | null;
	accessToken?: string | null;
};

/**
 * Resolves the directory groups for a completed OAuth login.
 *
 * The id_token is read first (no network, and it is what Authelia's `legacy`
 * claims policy fills). When it carries no groups, the userinfo endpoint is
 * asked with the access token. Errors and missing values resolve to `[]` so a
 * directory hiccup never blocks a login.
 */
export async function groupsForAccount(
	account: AccountTokens,
	options: {
		userInfoUrl?: string;
		wellKnownUrl?: string;
		fetchImpl?: typeof fetch;
	} = {},
): Promise<string[]> {
	if (account.idToken) {
		try {
			const groups = extractGroups(decodeJwt(account.idToken));
			if (groups.length > 0) return groups;
		} catch {
			// A malformed id_token is not fatal; fall through to userinfo.
		}
	}

	if (!account.accessToken) return [];

	const fetchImpl = options.fetchImpl ?? fetch;
	try {
		let userInfoUrl = options.userInfoUrl;
		const wellKnownUrl = options.wellKnownUrl;
		if (!userInfoUrl && wellKnownUrl) {
			const discovery = await fetchImpl(wellKnownUrl);
			if (discovery.ok) {
				const doc = (await discovery.json()) as { userinfo_endpoint?: string };
				userInfoUrl = doc.userinfo_endpoint;
			}
		}
		if (!userInfoUrl) return [];

		const response = await fetchImpl(userInfoUrl, {
			headers: { Authorization: `Bearer ${account.accessToken}` },
		});
		if (!response.ok) return [];
		return extractGroups((await response.json()) as Record<string, unknown>);
	} catch {
		return [];
	}
}
