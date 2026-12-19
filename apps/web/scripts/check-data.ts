// Build check sumber asli (PRD §4.2): gagal bila unit demo kosong, belum bersumber, atau tidak verbatim.
import { checkData } from "../src/lib/events/check";
import { events, sources, sourceTexts } from "../src/lib/events";

const errors = checkData(events, sources, sourceTexts);
if (errors.length) {
  console.error(`check:data gagal (${errors.length}):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
const turns = events.flatMap((e) => e.units).reduce((n, u) => n + u.turns.length, 0);
console.log(`check:data lolos: ${events.length} acara, ${turns} giliran bersumber.`);
