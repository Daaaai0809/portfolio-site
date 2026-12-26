import { defineScheduled } from "void";
import type { MediaController } from "../src/controller/media/mediaController";
import { createContainer } from "../src/di/container";
import { TOKENS } from "../src/di/tokens";

// NOTE: 毎日 3:00 (日本時間)。cron の時刻は UTC
export const cron = "0 18 * * *";

/** どの本文からも使われていないメディア (アップロードしたまま保存しなかったものなど) を片付ける */
export default defineScheduled(async (controller, env) => {
  const result = await createContainer(env, "scheduled")
    .get<MediaController>(TOKENS.MEDIA_CONTROLLER)
    .removeAllUnused(new Date(controller.scheduledTime));
  // NOTE: 例外にして、cron の実行を失敗として記録する
  if (!result.ok) throw new Error(result.error.message);
  console.log("使われていないメディアを片付けました", result.data);
});
