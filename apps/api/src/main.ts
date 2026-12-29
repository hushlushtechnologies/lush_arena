try {
  const { config } = await import("./config"); // loaded here so a mistake in .env prints one clear message
  if (config.databaseUrl) { const { Db } = await import("./db/database"); await (await new Db().open()).close(); } // a wrong address or password is reported here, before the framework starts
  const { createApp } = await import("./server");
  const { app } = await createApp();
  // Outside production the API also serves the local mailbox, which shows sign-in codes. Only this computer may reach it.
  if (config.host) await app.listen(config.port, config.host); else await app.listen(config.port);
  if (config.production && !config.visitorSecret) console.warn("\n  VISITOR_SECRET is not set. All visitors seem to come from one address, so one person's failed sign-ins can block everybody. See docs/deployment.md.");
  if (config.production && !config.staffTwoStep) console.warn("\n  STAFF_TWO_STEP=optional: staff can open the portal with a password alone. Take the setting away after the review.");
  if (config.production && !config.emailCode) console.warn("\n  EMAIL_CODE=optional: players can use rooms without confirming their email address. Take the setting away after the review.");
  console.log(`\n  Nexora Gaming API ready on http://localhost:${config.port}  (API docs: /docs)\n  Accounts and data: ${config.supabase ? `Supabase project ${new URL(config.supabase.url).hostname}` : "this computer, with demo data"}\n`);
} catch (e: any) {
  if (e?.name === "SetupError" || /local database/i.test(String(e?.message))) console.error(`\n  ${e.message}\n`);
  else if (e?.code === "EADDRINUSE") console.error(`\n  Port ${e.port} is already in use. Close the other program, or set API_PORT.\n`);
  else console.error(e);
  process.exit(1);
}
export {};
