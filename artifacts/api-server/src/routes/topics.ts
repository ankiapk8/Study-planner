import { Router, type IRouter, type Request, type Response } from "express";
import { db, userTopicsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { GetAllTopicsResponse, UpsertTopicsBody, UpsertTopicsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/topics", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const userId: string = req.user.id;
  const rows = await db
    .select()
    .from(userTopicsTable)
    .where(eq(userTopicsTable.userId, userId));

  const topicsMap: Record<string, unknown[]> = {};
  for (const row of rows) {
    topicsMap[row.storageKey] = (row.topics as unknown[]) ?? [];
  }

  res.json(GetAllTopicsResponse.parse({ topics: topicsMap }));
});

router.put("/topics/:storageKey", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = UpsertTopicsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const userId: string = req.user.id;
  const storageKey: string = String(req.params["storageKey"]);
  const { topics } = parsed.data;
  const topicsJson = sql`${JSON.stringify(topics)}::jsonb`;

  await db
    .insert(userTopicsTable)
    .values({
      userId,
      storageKey,
      topics: topicsJson,
    })
    .onConflictDoUpdate({
      target: [userTopicsTable.userId, userTopicsTable.storageKey],
      set: {
        topics: topicsJson,
        updatedAt: new Date(),
      },
    });

  res.json(UpsertTopicsResponse.parse({ topics }));
});

export default router;
