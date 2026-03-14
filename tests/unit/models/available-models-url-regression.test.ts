import { describe, expect, test, vi } from "vitest";
import type { Provider } from "@/types/provider";

const undiciRequestMock = vi.fn(async () => {
  return {
    statusCode: 200,
    body: {
      json: async () => ({
        data: [{ id: "gpt-5-codex" }],
      }),
      text: async () => "",
    },
  };
});

vi.mock("undici", () => {
  return {
    request: undiciRequestMock,
  };
});

vi.mock("@/repository/key", () => {
  return {
    validateApiKeyAndGetUser: vi.fn(async () => ({
      user: { id: 1, providerGroup: null, isEnabled: true, expiresAt: null },
      key: { providerGroup: null, name: "test-key" },
    })),
  };
});

vi.mock("@/lib/proxy-agent", () => {
  return {
    createProxyAgentForProvider: vi.fn(() => null),
  };
});

describe("handleAvailableModels - upstream URL regression", () => {
  test("OpenAI-compatible provider with versionless prefixed URL should not inject /v1", async () => {
    const { ProxyProviderResolver } = await import("@/app/v1/_lib/proxy/provider-selector");
    const { handleAvailableModels } = await import("@/app/v1/_lib/models/available-models");

    const openaiProvider = {
      id: 1,
      name: "openai-proxy",
      providerType: "codex",
      url: "https://upstream.example.com/openai",
      key: "upstream-api-key",
      preserveClientIp: false,
      allowedModels: null,
    } as unknown as Provider;

    vi.spyOn(ProxyProviderResolver, "selectProviderByType").mockImplementation(
      async (_authState, providerType) => {
        if (providerType === "codex") {
          return { provider: openaiProvider, context: {} as never };
        }
        return { provider: null, context: {} as never };
      }
    );

    const c = {
      req: {
        path: "/v1/models",
        header: (name: string) => {
          if (name.toLowerCase() === "authorization") return "Bearer user-api-key";
          return undefined;
        },
        query: () => undefined,
      },
      json: (body: unknown, status?: number) => {
        return new Response(JSON.stringify(body), {
          status: status ?? 200,
          headers: { "content-type": "application/json" },
        });
      },
    } as never;

    await handleAvailableModels(c);

    expect(undiciRequestMock).toHaveBeenCalledTimes(1);

    const [url, options] = undiciRequestMock.mock.calls[0] ?? [];
    expect(String(url)).toBe("https://upstream.example.com/openai/models");
    expect(options?.headers?.Authorization).toBe("Bearer upstream-api-key");
  });
});
