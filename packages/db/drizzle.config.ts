import { defineConfig } from "drizzle-kit";

const databaseUrl =
	process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;

if (!databaseUrl) {
	throw new Error(
		"Set MIGRATION_DATABASE_URL or DATABASE_URL before running Drizzle",
	);
}

export default defineConfig({
	schema: "./src/schema/index.ts",
	out: process.env.DRIZZLE_OUT ?? "./drizzle",
	dialect: "postgresql",
	dbCredentials: {
		url: databaseUrl,
	},
	extensionsFilters: ["postgis"],
	schemaFilter: ["public"],
	tablesFilter: ["*"],
});
