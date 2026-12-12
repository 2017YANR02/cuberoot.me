import { readFileSync, statSync } from "node:fs";
import { checkWindows, predict, train } from "../src/finger-stroke.ts";
import type { Channel, Finger, Label, StrokeModel, Window } from "../src/finger-stroke.ts";

function read<T>(path: string): T {
  if (statSync(path).size > 8 * 1024 * 1024) throw Error("Pilot input exceeds 8 MiB");
  return JSON.parse(readFileSync(path, "utf8"));
}

type Predictions = { id: string; group: string; performer: string;
  predictions: { channel: Channel; candidate: Finger | null }[] }[];

function evaluate(model: StrokeModel, predictions: Predictions, labels: Label[]) {
  const byId = new Map(predictions.map(p => [p.id, p]));
  if (byId.size !== predictions.length || labels.length !== byId.size || new Set(labels.map(l => l.id)).size !== labels.length)
    throw Error("Expected exactly one label for each prediction, including unknowns");
  return (["cube", "hand", "joint"] as const).map(channel => {
    let scored = 0, called = 0, correct = 0, unadjudicated = 0, unadjudicatedCalls = 0;
    const classes: Record<string, { total: number; correct: number }> = {};
    for (const label of labels) {
      const row = byId.get(label.id);
      if (!row) throw Error("Unknown prediction ID: " + label.id);
      if (model.groups.includes(row.group) || label.evidence !== "synthetic" && model.performers.includes(row.performer))
        throw Error("Training source or performer appears in evaluation: " + row.id);
      const result = row.predictions.find(p => p.channel === channel);
      if (!result) throw Error("Missing channel: " + row.id);
      if (!label.driver || !["synthetic", "visible"].includes(label.evidence)) {
        unadjudicated++;
        if (result.candidate) unadjudicatedCalls++;
        continue;
      }
      scored++;
      const count = classes[label.driver] ??= { total: 0, correct: 0 };
      count.total++;
      if (result.candidate) called++;
      if (result.candidate === label.driver) { correct++; count.correct++; }
    }
    return { channel, scored, called, correct, coverage: scored ? called / scored : null,
      accuracyWhenCalled: called ? correct / called : null, classes, unadjudicated, unadjudicatedCalls };
  });
}

function run(args: string[]) {
  const [action, first, second] = args;
  if (action === "score" && args.length === 4) return evaluate(read<StrokeModel>(first), read<Predictions>(second), read<Label[]>(args[3]));
  if (action === "train" && args.length === 4 && args[3] === "--require-comotion")
    return train(read<Window[]>(first), read<Label[]>(second), 2);
  if (args.length !== 3 || !["train", "predict"].includes(action)) {
    throw Error("Usage: finger-strokes.ts train WINDOWS.json LABELS.json [--require-comotion] | predict MODEL.json WINDOWS.json | score MODEL.json PREDICTIONS.json LABELS.json");
  }
  if (action === "train") return train(read<Window[]>(first), read<Label[]>(second));
  const model = read<StrokeModel>(first), windows = read<Window[]>(second);
  if (model.version !== 1 && model.version !== 2) throw Error("Unsupported stroke model version");
  checkWindows(windows);
  return windows.map(w => ({ id: w.id, move: w.move, stroke: w.stroke, boundary: w.boundary, group: w.group, performer: w.performer,
    startPtsMs: w.frames[0].ptsMs, endPtsMs: w.frames.at(-1)!.ptsMs,
    predictions: (["cube", "hand", "joint"] as const).map(channel => predict(model, w, channel)) }));
}
console.log(JSON.stringify(run(process.argv.slice(2)), null, 2));
