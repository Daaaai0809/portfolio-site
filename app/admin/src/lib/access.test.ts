import { describe, expect, test } from "bun:test";
import { AccessUnauthorizedError, authenticate, readAccessConfig } from "./access";

const env = {
  CF_ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
  CF_ACCESS_AUD: "aud",
  ALLOWED_GITHUB_LOGIN: "Daaaai0809",
};

describe("readAccessConfig", () => {
  test.each([
    "team.cloudflareaccess.com",
    "https://team.cloudflareaccess.com/",
    " https://team.cloudflareaccess.com ",
  ])("team domain %p をホスト名にそろえる", (teamDomain) => {
    expect(readAccessConfig({ ...env, CF_ACCESS_TEAM_DOMAIN: teamDomain }).teamDomain).toBe(
      "team.cloudflareaccess.com",
    );
  });

  test.each(["CF_ACCESS_TEAM_DOMAIN", "CF_ACCESS_AUD", "ALLOWED_GITHUB_LOGIN"] as const)(
    "%s が未設定なら例外にする (検証せずに通さない)",
    (key) => {
      expect(() => readAccessConfig({ ...env, [key]: " " })).toThrow();
    },
  );
});

describe("authenticate", () => {
  test("JWT のヘッダーがなければ 401 (AccessUnauthorizedError) にする", async () => {
    await expect(authenticate(undefined, readAccessConfig(env))).rejects.toBeInstanceOf(
      AccessUnauthorizedError,
    );
  });
});
