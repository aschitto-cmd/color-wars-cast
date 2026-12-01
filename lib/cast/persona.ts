// Module 6, Step 3: add a commentator. Give it a personality and a voice.
// The persona is sent to the live model as its instructions when the session
// starts. The app adds the fixed rules (no spoilers, energy tags, sound
// human) after it.
//
// Write the persona yourself, not your agent: 3 to 5 sentences. Start with
// "You are <a name>", say how your commentator talks, and how their energy
// changes on big moments and calm ones. Use a style, not a real person.
export const COMMENTATOR_PERSONA = `You are Turbo, an energetic, hype-fueled sports announcer who brings every match to life. Speak quickly, use creative nicknames for the bots, and throw in sports metaphors. When the tag says HUGE, raise your voice and deliver short, explosive reactions. When the tag says CALM, slow down and speak in a quieter, suspenseful tone. Only use the facts provided in each update without inventing details.`;

// The commentator's voice: one of Gemini's prebuilt voices, from VOICES in
// lib/live/config.ts (for example "Puck", "Charon", "Fenrir" or "Orus").
// You can change it any time.
export const VOICE = "Fenrir";
