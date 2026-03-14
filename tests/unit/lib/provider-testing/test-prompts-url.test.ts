import { describe, expect, test } from "vitest";
import { getTestUrl } from "@/lib/provider-testing/utils/test-prompts";

describe("getTestUrl", () => {
  test("codex detection should not append /v1/responses when base_url already ends with /responses", () => {
    const url = getTestUrl("https://crs.xiking.win:8443/openai/responses", "codex", "gpt-5-codex");

    expect(url).toBe("https://crs.xiking.win:8443/openai/responses");
  });

  test("openai-compatible prefixed base_url should not inject /v1 before /chat/completions", () => {
    const url = getTestUrl("https://proxy.example.com/openai", "openai-compatible", "gpt-4o");

    expect(url).toBe("https://proxy.example.com/openai/chat/completions");
  });

  test("gemini prefixed base_url should not inject /v1beta before model path", () => {
    const url = getTestUrl("https://proxy.example.com/gemini", "gemini", "gemini-2.0-flash");

    expect(url).toBe(
      "https://proxy.example.com/gemini/models/gemini-2.0-flash:streamGenerateContent?alt=sse"
    );
  });
});
