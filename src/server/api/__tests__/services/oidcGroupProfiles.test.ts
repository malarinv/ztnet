/**
 * Group -> profile mapping for OIDC logins. A regression here silently grants
 * the wrong ztnet profile (quota and instance authority), so precedence,
 * malformed configuration and the group-claim shapes are pinned explicitly.
 */
import { SignJWT } from "jose";
import {
	DEFAULT_PROFILE_MAP,
	extractGroups,
	groupsForAccount,
	parseProfileMap,
	resolveProfile,
} from "~/lib/oidcGroupProfiles";

const MAP_BACKUP = process.env.ZTNET_OIDC_GROUP_MAP;

afterEach(() => {
	if (MAP_BACKUP === undefined) {
		// biome-ignore lint/performance/noDelete: must actually unset the env key
		delete process.env.ZTNET_OIDC_GROUP_MAP;
	} else {
		process.env.ZTNET_OIDC_GROUP_MAP = MAP_BACKUP;
	}
});

const signIdToken = (claims: Record<string, unknown>) =>
	new SignJWT(claims)
		.setProtectedHeader({ alg: "HS256" })
		.setIssuedAt()
		.sign(new TextEncoder().encode("test-secret-test-secret-test-secret"));

describe("parseProfileMap", () => {
	it("uses the default map when the env var is unset", () => {
		// biome-ignore lint/performance/noDelete: must actually unset the env key
		delete process.env.ZTNET_OIDC_GROUP_MAP;
		const map = parseProfileMap();
		expect(map.app_admin).toBe("ztnet_admin");
		expect(map["platform-team"]).toBe("ztnet_operator");
		expect(map.app_users).toBe("ztnet_user");
		// The profile-named groups themselves are mapped, so a portal-requested
		// group actually grants its profile.
		expect(map.ztnet_operator).toBe("ztnet_operator");
	});

	it("falls back to the default on malformed JSON instead of failing login", () => {
		const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
		const map = parseProfileMap("{not json");
		expect(map.app_admin).toBe("ztnet_admin");
		expect(warn).toHaveBeenCalledWith(
			"oidc-profile: invalid ZTNET_OIDC_GROUP_MAP, ignoring",
		);
		warn.mockRestore();
	});

	it("drops unknown profile names, empty tokens and non-array groups", () => {
		const map = parseProfileMap(
			JSON.stringify({
				superuser: ["app_admin"],
				ztnet_user: ["app_users", "  ", 7],
				ztnet_admin: "app_admin",
			}),
		);
		expect(map).toEqual({ app_users: "ztnet_user" });
	});

	it("keeps the stronger profile when a group is listed twice", () => {
		const map = parseProfileMap(
			JSON.stringify({
				ztnet_user: ["shared-group"],
				ztnet_admin: ["shared-group"],
			}),
		);
		expect(map["shared-group"]).toBe("ztnet_admin");
	});

	it("returns an empty map when the JSON is not an object", () => {
		expect(parseProfileMap(JSON.stringify(["app_admin"]))).toEqual({});
	});
});

describe("resolveProfile", () => {
	const map = {
		app_admin: "ztnet_admin" as const,
		"platform-team": "ztnet_operator" as const,
		app_users: "ztnet_user" as const,
	};

	it("returns the highest granted profile regardless of group order", () => {
		expect(resolveProfile(["app_users", "app_admin"], map)).toBe("ztnet_admin");
		expect(resolveProfile(["app_users", "platform-team"], map)).toBe("ztnet_operator");
	});

	it("returns null when no group matches", () => {
		expect(resolveProfile(["unrelated"], map)).toBeNull();
		expect(resolveProfile([], map)).toBeNull();
	});

	it("trims group names from the claim", () => {
		expect(resolveProfile([" app_users "], map)).toBe("ztnet_user");
	});
});

describe("extractGroups", () => {
	it("reads an array claim (Authelia)", () => {
		expect(extractGroups({ groups: ["app_admin", "app_users"] })).toEqual([
			"app_admin",
			"app_users",
		]);
	});

	it("splits a space- or comma-separated string claim", () => {
		expect(extractGroups({ groups: "app_users, media_users" })).toEqual([
			"app_users",
			"media_users",
		]);
		expect(extractGroups({ groups: "app_users media_users" })).toEqual([
			"app_users",
			"media_users",
		]);
	});

	it("returns an empty list when the claim is missing or not a group shape", () => {
		expect(extractGroups({})).toEqual([]);
		expect(extractGroups({ groups: 42 })).toEqual([]);
	});
});

describe("groupsForAccount", () => {
	const fetchMock = jest.fn();

	afterEach(() => fetchMock.mockReset());

	it("reads groups from the id_token without any network call", async () => {
		const idToken = await signIdToken({ sub: "u1", groups: ["app_admin"] });
		expect(await groupsForAccount({ idToken }, { fetchImpl: fetchMock })).toEqual([
			"app_admin",
		]);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("falls back to userinfo when the id_token carries no groups", async () => {
		const idToken = await signIdToken({ sub: "u1" });
		fetchMock.mockResolvedValue(Response.json({ groups: ["media_users"] }));
		const groups = await groupsForAccount(
			{ idToken, accessToken: "token" },
			{ userInfoUrl: "https://idp/userinfo", fetchImpl: fetchMock },
		);
		expect(groups).toEqual(["media_users"]);
		expect(fetchMock).toHaveBeenCalledWith("https://idp/userinfo", {
			headers: { Authorization: "Bearer token" },
		});
	});

	it("discovers the userinfo endpoint from the well-known document", async () => {
		fetchMock
			.mockResolvedValueOnce(Response.json({ userinfo_endpoint: "https://idp/me" }))
			.mockResolvedValueOnce(Response.json({ groups: ["app_users"] }));
		const groups = await groupsForAccount(
			{ accessToken: "token" },
			{
				wellKnownUrl: "https://idp/.well-known/openid-configuration",
				fetchImpl: fetchMock,
			},
		);
		expect(groups).toEqual(["app_users"]);
		expect(fetchMock).toHaveBeenNthCalledWith(
			1,
			"https://idp/.well-known/openid-configuration",
		);
		expect(fetchMock).toHaveBeenNthCalledWith(2, "https://idp/me", {
			headers: { Authorization: "Bearer token" },
		});
	});

	it("resolves to an empty list on a malformed id_token, HTTP error or fetch rejection", async () => {
		expect(
			await groupsForAccount({ idToken: "not-a-jwt" }, { fetchImpl: fetchMock }),
		).toEqual([]);

		fetchMock.mockResolvedValue(new Response("nope", { status: 401 }));
		expect(
			await groupsForAccount(
				{ accessToken: "token" },
				{ userInfoUrl: "https://idp/userinfo", fetchImpl: fetchMock },
			),
		).toEqual([]);

		fetchMock.mockRejectedValue(new Error("network down"));
		expect(
			await groupsForAccount(
				{ accessToken: "token" },
				{ userInfoUrl: "https://idp/userinfo", fetchImpl: fetchMock },
			),
		).toEqual([]);
	});
});

describe("DEFAULT_PROFILE_MAP", () => {
	it("grants every profile from exactly one of its groups", () => {
		expect(Object.keys(DEFAULT_PROFILE_MAP)).toEqual([
			"ztnet_admin",
			"ztnet_operator",
			"ztnet_user",
		]);
	});
});
