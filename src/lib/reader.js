import { createWorker } from 'tesseract.js';

let workerPromise = null;

// The English language data downloads once (a few MB) and is cached by the browser.
export function loadReader() {
  if (!workerPromise) {
    workerPromise = createWorker('eng').catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

// Keeps lines that look like real words and drops OCR noise like "|~ ;".
export function cleanText(raw) {
  return raw
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => (line.match(/[a-z0-9]/gi) ?? []).length >= 3)
    .join('\n');
}

export async function readText(image) {
  const worker = await loadReader();
  const { data } = await worker.recognize(image);
  return data.confidence < 40 ? '' : cleanText(data.text);
}