// Browser half of export_review_pose.mjs. Use the product detector, fitter and camera projection.
import { PoseFitter } from "../../../core/packages/client/lib/video-recon/engine/pose-fitter";
import { PoseWorkerPool } from "../../../core/packages/client/lib/video-recon/engine/pose-worker-pool";
import { videoCubeProjection } from "../../../core/packages/client/lib/video-recon/engine/cube-projection";
import type {
  FrameResult,
  WorkerResponse,
} from "../../../core/packages/client/lib/video-recon/engine/detector";
import type {
  FittedGeometry,
  FittedPose,
} from "../../../core/packages/client/lib/video-recon/engine/pose-types";
import geometry from "../../../core/packages/client/lib/video-recon/pose-fitter/tables/render-geometry.json";

const base = new URL("/vendor/video-recon/", location.href).href;
const worker = new Worker(base + "workers/inference.js", { type: "module" });
function request(payload: object, transfer: Transferable[] = []): Promise<WorkerResponse> {
  return new Promise((resolve, reject) => {
    worker.onerror = (event) => reject(new Error(event.message));
    worker.onmessage = ({ data }) => {
      if (data.type === "error") reject(new Error(data.message));
      if (data.type === "result" || data.type === "ready") resolve(data);
    };
    worker.postMessage(payload, transfer);
  });
}
const manifest = await (await fetch(base + "models/detector.json")).json();
const settings = {
  thresholds: manifest.classThresholds,
  presenceThreshold: manifest.presenceThreshold,
  bboxThreshold: manifest.bbox.threshold,
  roiPadding: manifest.tracking.roiPadding,
};
const ready = await request({
  type: "init",
  baseUrl: base,
  manifest,
  size: manifest.defaultSize,
  backend: "wasm",
});
const pool = new PoseWorkerPool(base, 2);
const fitter = new PoseFitter(base, pool);
interface Exposure {
  frame: number;
  ptsMs: number;
  url: string;
  sha256: string;
}
export async function measure(rows: Exposure[]) {
  const pending: Promise<FittedPose>[] = [],
    detections: FrameResult[] = [];
  const intervals = rows
    .slice(1)
    .map((r, i) => r.ptsMs - rows[i].ptsMs)
    .filter((d) => d > 0)
    .sort((a, b) => a - b);
  const fps = intervals.length ? 1000 / intervals[Math.floor(intervals.length / 2)] : 30;
  let previous: FittedGeometry | undefined;
  for (const row of rows) {
    const bitmap = await createImageBitmap(await (await fetch(row.url)).blob());
    const response = await request({ type: "frame", bitmap, settings, resetTracking: !pending.length }, [
      bitmap,
    ]);
    if (response.type !== "result") throw new Error("Expected a detector frame");
    detections.push(response.result);
    pending.push(
      fitter.fit(response.result, pending.length === 0, row.ptsMs / 1000, fps, {
        scramble: "",
        turningStartFrame: null,
        video: true,
      }),
    );
  }
  await fitter.flush();
  const fits = await Promise.all(pending);
  return {
    models: ready.type === "ready" ? ready.models : null,
    frames: fits.map((pose, i) => {
      const row = rows[i],
        result = detections[i],
        fit = pose.bank[0];
      const { sourceWidth: w, sourceHeight: h } = result.transform;
      const usable = fit && !pose.pose_flag_reason && !pose.pose_geometry_flag_reason;
      const project = (g: FittedGeometry) =>
        videoCubeProjection(g, w, h).map((f) => ({
          face: f.face,
          layer: geometry.layers[g.axis][f.face],
          xy: f.points,
        }));
      const faces = usable ? project(fit) : [];
      const rigid =
        usable && previous?.axis === fit.axis ? project({ ...fit, angles: previous.angles }) : [];
      previous = usable ? fit : undefined;
      return {
        frame: row.frame,
        ptsMs: row.ptsMs,
        sha256: row.sha256,
        width: w,
        height: h,
        pipeline: pose.pipelineVersion,
        flag: pose.pose_flag_reason || pose.pose_geometry_flag_reason || null,
        axis: fit?.axis,
        angles: fit?.angles,
        score: fit?.score,
        valid: fit?.valid.filter(Boolean).length,
        landmarks: result.detections.filter((p) => p.classId < 3).length,
        stickers: result.detections.filter((p) => p.classId >= 3).length,
        flat: fit?.flat_fallback,
        faces,
        rigid,
      };
    }),
  };
}
