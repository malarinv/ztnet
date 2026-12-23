import { AccessLevel, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * The three ztnet profiles the OIDC group map (`ZTNET_OIDC_GROUP_MAP`) assigns.
 * They are platform-owned: re-running the seed re-asserts these values, so a
 * changed quota is a change here, not in the admin UI.
 *
 * `accessLevel` is not enforced by ztnet today; it is set to match the profile's
 * intent so it becomes correct if the app starts reading it.
 */
export const PLATFORM_USER_GROUPS = [
	{
		name: "ztnet_admin",
		description: "Instance administrator (OIDC profile ztnet_admin)",
		accessLevel: AccessLevel.ADMINISTRATIVE,
		maxNetworks: 50,
		isDefault: false,
	},
	{
		name: "ztnet_operator",
		description: "Power user / operator (OIDC profile ztnet_operator)",
		accessLevel: AccessLevel.WRITE,
		maxNetworks: 20,
		isDefault: false,
	},
	{
		name: "ztnet_user",
		description: "Standard user (OIDC profile ztnet_user)",
		accessLevel: AccessLevel.WRITE,
		maxNetworks: 5,
		isDefault: true,
	},
] as const;

export async function seedUserGroups() {
	for (const group of PLATFORM_USER_GROUPS) {
		await prisma.userGroup.upsert({
			where: { name: group.name },
			create: group,
			update: {
				description: group.description,
				accessLevel: group.accessLevel,
				maxNetworks: group.maxNetworks,
				isDefault: group.isDefault,
			},
		});
	}
	// biome-ignore lint/suspicious/noConsoleLog: seed progress
	console.log("Seeding:: User Groups complete!");
}
