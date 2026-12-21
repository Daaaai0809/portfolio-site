import { describe, expect, test } from "bun:test";
import { readGithubToken } from "./githubConfig";

describe("readGithubToken", () => {
  test("前後の空白を除いたトークンを返す", () => {
    expect(readGithubToken({ GITHUB_TOKEN: " token " })).toBe("token");
  });

  test.each([undefined, "", " "])("%p なら例外にする (未認証で呼ばない)", (token) => {
    expect(() => readGithubToken({ GITHUB_TOKEN: token })).toThrow();
  });
});
