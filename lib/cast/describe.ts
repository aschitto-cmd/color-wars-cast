// Module 6, Step 2: what the live commentator is told. Each time it finishes
// a line, the app sums up what happened since (lib/cast/events.ts) and sends
// your text to the commentator, who answers it out loud.
//
// This is plain code, no AI. It turns the numbers into one short update that
// starts with an energy tag, names both players, and says what is new.
import { ENERGY_TAGS } from "@/lib/cast/events";
import type { LiveState, LiveUpdate } from "@/lib/cast/events";
import type { Side, Standing } from "@/lib/cast/types";

const MAX_WORDS = 60;

/** Rotating lead-ins, picked with update.line, so lines never start alike. */
const LEAD_INS = ["", "Now, ", "Here's the latest: ", "Meanwhile, "];

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function name(state: LiveState, side: Side) {
  return side === "red" ? state.red : state.blue;
}

function record(standing: Standing | null) {
  return standing
    ? ` (seed ${standing.rank}, ${standing.w}-${standing.d}-${standing.l}, ${plural(standing.points, "point")})`
    : "";
}

/** The score now, in one sentence. */
function scoreSentence(state: LiveState) {
  return `Score now: ${state.red} ${state.score.red}, ${state.blue} ${state.score.blue}.`;
}

/** Facts about what happened since the last update, best first. */
function newFacts(update: LiveUpdate, state: LiveState): string[] {
  const facts: string[] = [];
  const gapNow = state.score.red - state.score.blue;
  if (update.comeback) {
    const { side, behind } = update.comeback;
    facts.push(
      `${name(state, side)} was ${plural(behind, "square")} behind and now leads`,
    );
  } else if (update.leadChanges.length > 0) {
    const last = update.leadChanges[update.leadChanges.length - 1];
    facts.push(
      update.leadChanges.length > 1
        ? `the lead changed hands ${update.leadChanges.length} times, and ${name(state, last.side)} has it now`
        : `${name(state, last.side)} takes the lead`,
    );
  }
  if (update.swing) {
    facts.push(
      `${name(state, update.swing.side)} moved the gap by ${plural(update.swing.amount, "square")} in a few turns`,
    );
  }
  if (update.bombs > 0) {
    facts.push(`${plural(update.bombs, "bomb")} went off`);
  }
  if (update.flipped > 0) {
    facts.push(`${plural(update.flipped, "square")} changed color`);
  }
  if (facts.length < 2) {
    const { red, blue } = update.gained;
    if (red !== 0 || blue !== 0) {
      const verb = (n: number) => (n >= 0 ? "added" : "lost");
      facts.push(
        `${state.red} ${verb(red)} ${plural(Math.abs(red), "square")} and ${state.blue} ${verb(blue)} ${plural(Math.abs(blue), "square")}, so the gap went from ${Math.abs(update.gapThen)} to ${Math.abs(gapNow)}`,
      );
    }
  }
  return facts;
}

/** A story from the running stats, for a stretch with nothing new. */
function story(update: LiveUpdate, state: LiveState): string {
  const options: string[] = [];
  if (state.stalled) {
    options.push(
      `${name(state, state.stalled.side)} has not added a square in ${state.stalled.turns} turns`,
    );
  }
  options.push(
    `lately ${state.red} added ${state.momentum.red} squares and ${state.blue} added ${state.momentum.blue}`,
  );
  if (state.longestLead) {
    options.push(
      `${name(state, state.longestLead.side)} held the longest lead so far, ${state.longestLead.turns} turns`,
    );
  }
  if (state.biggestSwing) {
    options.push(
      `the biggest swing so far was ${plural(state.biggestSwing.amount, "square")} for ${name(state, state.biggestSwing.side)}`,
    );
  }
  options.push(
    `the lead has changed hands ${plural(state.leadChanges, "time")} so far`,
  );
  options.push(`${state.painted}% of the board is painted`);
  options.push(`${plural(state.lastTurn - state.turn, "turn")} to go`);
  return options[update.line % options.length];
}

/** Who won, from the official result. Only the final and wrap-up use it. */
function resultSentence(state: LiveState) {
  const winner = state.result?.winner;
  if (winner === "red" || winner === "blue") {
    return `${name(state, winner)} wins`;
  }
  if (winner === "draw") return "it ends in a draw";
  return "the game is over";
}

/** Join the parts, dropping the last ones until the update fits. */
function fit(tag: string, parts: string[]): string {
  const list = [...parts];
  while (list.length > 1 && wordCount(`${tag} ${list.join(" ")}`) > MAX_WORDS) {
    list.pop();
  }
  return `${tag} ${list.join(" ")}`;
}

/**
 * One short update about `update`, in plain English, starting with its
 * energy tag. Uses only `update` and `state` (what has happened so far).
 */
export function describeUpdate(update: LiveUpdate, state: LiveState): string {
  const tag = ENERGY_TAGS[update.energy];
  const versus = `${state.red} on red against ${state.blue} on blue`;

  if (update.kind === "pregame") {
    return fit(tag, [
      `${state.red}${record(state.stakes.red)} takes red.`,
      `${state.blue}${record(state.stakes.blue)} takes blue.`,
      "Who will take the board?",
    ]);
  }

  if (update.kind === "start") {
    return fit(tag, [`The game is on, ${versus}.`, scoreSentence(state)]);
  }

  if (update.kind === "final") {
    return fit(tag, [
      `The game is over, and ${resultSentence(state)}.`,
      scoreSentence(state),
    ]);
  }

  if (update.kind === "postgame") {
    const fact = state.biggestSwing
      ? `the biggest swing was ${plural(state.biggestSwing.amount, "square")} for ${name(state, state.biggestSwing.side)}`
      : `the lead changed hands ${plural(state.leadChanges, "time")}`;
    return fit(tag, [
      `That is the game: ${resultSentence(state)}.`,
      scoreSentence(state),
      `Looking back, ${fact}.`,
    ]);
  }

  // A play update: new facts first, a story when nothing is new.
  const facts = newFacts(update, state);
  if (facts.length === 0) facts.push(story(update, state));
  const leadIn = LEAD_INS[update.line % LEAD_INS.length];
  const sentence = `${leadIn ? leadIn : ""}${facts.slice(0, 2).join(", and ")}.`;
  const parts = [leadIn ? sentence : cap(sentence)];
  if (update.showScore) parts.push(scoreSentence(state));
  // Always name both players, even when the fact names only one.
  const joined = parts.join(" ");
  if (!joined.includes(state.red) || !joined.includes(state.blue)) {
    parts.push(`It is ${versus}.`);
  }
  return fit(tag, parts);
}
