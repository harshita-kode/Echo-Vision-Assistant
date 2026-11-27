const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;

export function speak(text, rate = 1) {
  if (!synth) return;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = rate;
  synth.speak(utterance);
}

export function stopSpeaking() {
  synth?.cancel();
}

export function isSpeaking() {
  return Boolean(synth?.speaking);
}