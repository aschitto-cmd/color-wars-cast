// @vitest-environment node
// traceLine() with a fake Langfuse: no keys, no network.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TracedLine } from "@/lib/live/report";

type Call = {
  name: string;
  attributes: Record<string, unknown>;
  options: {
    asType?: string;
    startTime?: Date;
    parentSpanContext?: { traceId: string };
  };
  trace: Record<string, unknown>;
  endedAt?: Date;
};
const calls: Call[] = [];
let traceAttributes: Record<string, unknown> = {};

vi.mock("@langfuse/tracing", () => ({
  propagateAttributes: <T>(params: Record<string, unknown>, fn: () => T): T => {
    const before = traceAttributes;
    traceAttributes = { ...before, ...params };
    try {
      return fn();
    } finally {
      traceAttributes = before;
    }
  },
  startObservation: (
    name: string,
    attributes: Record<string, unknown>,
    options: Call["options"],
  ) => {
    const call: Call = {
      name,
      attributes,
      options,
      trace: { ...traceAttributes },
    };
    calls.push(call);
    return { end: (at?: Date) => void (call.endedAt = at) };
  },
  createTraceId: async (seed: string) => `trace-${seed}`,
}));

const { traceLine } = await import("@/lib/cast/trace");

function fakeLine(
  broadcastId: string,
  line: number,
  firstAudio = true,
): TracedLine {
  return {
    broadcastId,
    gameId: "g7",
    line,
    kind: "play",
    energy: "HUGE",
    update: "[HUGE MOMENT, go wild] Ada and Bo trade the lead.",
    transcript: "Unbelievable!",
    usage: { promptTokenCount: 400, responseTokenCount: 120 },
    sentAt: "2026-12-01T10:00:00.000Z",
    firstAudioAt: firstAudio ? "2026-12-01T10:00:00.900Z" : null,
    endedAt: "2026-12-01T10:00:05.000Z",
    latencyMs: firstAudio ? 900 : null,
    audioSeconds: 4,
    model: "gemini-3.8-live",
    voice: "Fenrir",
    persona: "Turbo",
    tokens: {
      input: 400,
      output: 120,
      total: 520,
      input_text: 400,
      input_audio: 0,
      output_text: 0,
      output_audio: 120,
      thoughts: 0,
    },
    cost: { input: 0.0002, output: 0.0012, total: 0.0014 },
  };
}

describe("traceLine", () => {
  beforeEach(() => {
    calls.length = 0;
    vi.stubEnv("LANGFUSE_PUBLIC_KEY", "pk-lf-test");
    vi.stubEnv("LANGFUSE_SECRET_KEY", "sk-lf-test");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sends nothing without Langfuse keys", async () => {
    vi.stubEnv("LANGFUSE_PUBLIC_KEY", "");
    vi.stubEnv("LANGFUSE_SECRET_KEY", "");
    await traceLine(fakeLine("b-1", 2));
    expect(calls).toHaveLength(0);
  });

  it("sends one commentary-line generation with tokens, cost, times and metadata", async () => {
    const line = fakeLine("b-1", 2);
    await traceLine(line);
    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call.name).toBe("commentary-line");
    expect(call.options.asType).toBe("generation");
    expect(call.options.startTime).toEqual(new Date(line.sentAt));
    expect(call.endedAt).toEqual(new Date(line.endedAt));
    expect(call.attributes).toMatchObject({
      model: "gemini-3.8-live",
      input: line.update,
      output: line.transcript,
      completionStartTime: new Date(line.firstAudioAt!),
      usageDetails: line.tokens,
      costDetails: line.cost,
      metadata: {
        gameId: "g7",
        line: 2,
        energy: "HUGE",
        persona: "Turbo",
        voice: "Fenrir",
        latencyMs: 900,
        audioSeconds: 4,
      },
    });
    expect(call.trace).toEqual({ sessionId: "b-1", traceName: "broadcast" });
  });

  it("puts lines of one broadcast in one trace, and a new broadcast in a new one", async () => {
    await traceLine(fakeLine("b-1", 1));
    await traceLine(fakeLine("b-1", 2));
    await traceLine(fakeLine("b-2", 1));
    const ids = calls.map((c) => c.options.parentSpanContext?.traceId);
    expect(ids[0]).toBeTruthy();
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  it("leaves out completionStartTime when no audio came", async () => {
    await traceLine(fakeLine("b-3", 1, false));
    expect(calls[0].attributes).not.toHaveProperty("completionStartTime");
  });
});
