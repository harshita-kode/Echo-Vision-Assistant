import '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';

let modelPromise = null;

// Loads the small COCO-SSD model once (about 5 MB) and reuses it.
export function loadDetector() {
  if (!modelPromise) {
    modelPromise = cocoSsd.load({ base: 'lite_mobilenet_v2' }).catch((err) => {
      modelPromise = null; // allow a retry
      throw err;
    });
  }
  return modelPromise;
}

export async function detect(video) {
  const model = await loadDetector();
  return model.detect(video, 20);
}