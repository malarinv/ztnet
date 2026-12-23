import { updateUserId } from "./seeds/update-user-id";
import { seedUserOptions } from "./seeds/user-option.seed";
import { seedUserGroups } from "./seeds/user-groups";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
	await seedUserGroups();
	await seedUserOptions();
	await updateUserId();
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
