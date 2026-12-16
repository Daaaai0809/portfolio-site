import { createRoute } from "honox/factory";
import { callWeb } from "../lib/web-client";

export default createRoute(async (c) => {
  const health = await callWeb(c.env, (web) => web.ping());
  return c.render(
    <div class="py-8 text-center">
      <title>Admin</title>
      <h1 class="text-3xl font-bold">Admin</h1>
      <section class="mt-6">
        <h2 class="text-xl font-bold">web (AdminService) との疎通</h2>
        {health.ok ? (
          <p>
            {health.data.message} (D1: {health.data.db ? "OK" : "NG"}, {health.data.at})
          </p>
        ) : (
          <p class="text-danger-600">
            {health.error.code}: {health.error.message}
          </p>
        )}
      </section>
    </div>,
  );
});
