import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { BlogSummarizer } from "./blogSummarizer";

const setup = (response: unknown) => {
  const calls: unknown[][] = [];
  const summarizer = new BlogSummarizer(
    {
      run: async (...args: unknown[]) => {
        calls.push(args);
        return response;
      },
    } as unknown as Ai,
    "gateway-id",
  );
  return { calls, generate: () => summarizer.generate({ title: "タイトル", body: "本文" }) };
};
const completion = (content: string | null, finish_reason = "stop") => ({
  choices: [{ message: { content }, finish_reason }],
});

describe("BlogSummarizer", () => {
  test("AI Gateway を介して呼び出し、改行を除いた要約を返す", async () => {
    const { calls, generate } = setup(completion("\n1 文目。\n2 文目。 "));
    expect(await generate()).toBe("1 文目。 2 文目。");
    const [[model, inputs, options]] = calls as [[string, object, object]];
    expect(model).toBe("@cf/deepseek-ai/deepseek-v4.1-flash-1214");
    expect(inputs).toMatchObject({
      messages: [{ role: "system" }, { role: "user", content: "# タイトル\n\n本文" }],
      reasoning_effort: "none",
    });
    expect(options).toEqual({ gateway: { id: "gateway-id" } });
  });

  test.each([
    ["空", completion(" ")],
    ["null", completion(null)],
    ["想定外の形", {}],
    ["途中で切れた", completion("途中まで", "length")],
  ])("応答が%sなら例外を投げる", async (_name, response) => {
    await expect(setup(response).generate()).rejects.toThrow();
  });
});
