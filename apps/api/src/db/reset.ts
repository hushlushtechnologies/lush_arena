import { rmSync } from "node:fs";
import { config } from "../config";
import { lockFolder } from "./lock";
if (config.databaseUrl || !config.dataDir) { console.error("DATABASE_URL is set. This command only resets the embedded local database."); process.exit(1); }
try { await lockFolder(config.dataDir, 0); } catch { console.error("The API is running and using the database. Stop it first (Ctrl+C in its window), then run this again."); process.exit(1); }
rmSync(config.dataDir, { recursive: true, force: true });
console.log("Local database removed. It is rebuilt with fresh demo data the next time the API starts.");
process.exit(0);
