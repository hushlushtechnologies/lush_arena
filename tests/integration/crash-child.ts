process.env.LUSH_DB = "local";
const { Db } = await import("../../apps/api/src/db/database");
const db = await new Db().open(process.argv[2]!);
await db.script("create table if not exists t (n int primary key, pad text)");
const from = (await db.one("select coalesce(max(n),0)::int as n from t"))!.n as number;
console.log(`open ${from}`);
for (let n = from + 1; ; n++) { await db.run("insert into t values ($1, repeat('x', 500))", [n]); console.log(`row ${n}`); }
