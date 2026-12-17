import { careers } from "@portfolio/db";
import { WorkerEntrypoint } from "cloudflare:workers";
import { asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";

type Env = { DB: D1Database; BUCKET: R2Bucket };

// NOTE: PoC (#72)。admin から Service Binding で呼ばれる RPC のエントリポイント
export class AdminService extends WorkerEntrypoint<Env> {
  async ping() {
    const rows = await drizzle(this.env.DB).select().from(careers).orderBy(asc(careers.sortOrder));
    const objects = await this.env.BUCKET.list({ limit: 5 });
    return { careers: rows.length, objects: objects.objects.length };
  }
}
