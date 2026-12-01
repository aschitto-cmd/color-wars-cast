// @vitest-environment node
import { describe, expect, it } from "vitest";
import { describeUpdate } from "@/lib/cast/describe";
import {
  ENERGY_TAGS,
  pregameUpdate,
  postgameUpdate,
  stateAt,
  summarizeSince,
} from "@/lib/cast/events";
import { sampleGameData } from "@/lib/cast/game";

const game = sampleGameData();
const last = game.turns.length - 1;
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const spoilers = /\bwins?\b|\bwon\b|\bfinal\b|\bbeats?\b/i;

describe("describeUpdate", () => {
  it("starts with the energy tag, names both players and stays short for a whole game", () => {
    let from = 0;
    for (let to = 0, line = 2; to <= last; to += 60, line++) {
      const update = summarizeSince(game, from, to, line);
      const text = describeUpdate(update, stateAt(game, to));
      expect(text.startsWith(ENERGY_TAGS[update.energy] + " ")).toBe(true);
      expect(text).toContain(game.red);
      expect(text).toContain(game.blue);
      expect(words(text)).toBeLessThanOrEqual(60);
      expect(text).not.toMatch(/[{}]/);
      if (update.kind === "play") expect(text).not.toMatch(spoilers);
      from = to;
    }
  });

  it("gives the score only when showScore is true, and the swing with its number", () => {
    const update = summarizeSince(game, 100, 140, 4);
    const state = stateAt(game, 140);
    const text = describeUpdate({ ...update, showScore: true }, state);
    expect(text).toContain(String(state.score.red));
    expect(text).toContain(String(state.score.blue));
    const quiet = describeUpdate({ ...update, showScore: false }, state);
    expect(quiet).not.toContain("Score now");
    const swung = {
      ...update,
      swing: { side: "red" as const, amount: 23 },
    };
    expect(describeUpdate(swung, state)).toContain("23");
  });

  it("gives both records in the pre-game and says who won only at the end", () => {
    const pre = describeUpdate(pregameUpdate(game), stateAt(game, 0));
    expect(pre).not.toMatch(spoilers);
    const { red, blue } = game.stakes ?? { red: null, blue: null };
    for (const s of [red, blue]) {
      if (s) expect(pre).toContain(`${s.w}-${s.d}-${s.l}`);
    }
    const state = stateAt(game, last);
    const final = describeUpdate(
      summarizeSince(game, last - 5, last, 9),
      state,
    );
    expect(final).toMatch(/over/);
    const post = describeUpdate(postgameUpdate(game, 10), state);
    expect(post.startsWith(ENERGY_TAGS.EXCITED)).toBe(true);
  });

  it("starts two lines in a row differently", () => {
    const opening = (t: string) =>
      t
        .replace(/^\[[^\]]*\]\s*/, "")
        .split(/\s+/)
        .slice(0, 3)
        .join(" ");
    for (const line of [4, 5, 6, 7]) {
      const a = describeUpdate(
        summarizeSince(game, 600, 700, line),
        stateAt(game, 700),
      );
      const b = describeUpdate(
        summarizeSince(game, 600, 700, line + 1),
        stateAt(game, 700),
      );
      expect(opening(a)).not.toBe(opening(b));
    }
  });
});
