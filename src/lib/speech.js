/**
 * Browser Web Speech API helper preferring Telugu ('te-*'), then Indian English ('en-IN').
 */
export function speakTelugu(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return;
  }

  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(String(text));
  const voices = window.speechSynthesis.getVoices();

  const selectedVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith('te')) ||
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => v.default) ||
    voices[0];

  if (selectedVoice) {
    utter.voice = selectedVoice;
    utter.lang = selectedVoice.lang;
  } else {
    utter.lang = 'en-IN';
  }

  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
}

/**
 * Creates a continuous browser SpeechRecognition instance with safe error logging
 * and automatic restart while `isCallActiveRef.current` remains true.
 */
export function createSpeechRecognizer({
  lang = 'te-IN',
  isCallActiveRef,
  onResult,
} = {}) {
  if (typeof window === 'undefined') return null;
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;

  const recognition = new SpeechRecognition();
  recognition.lang = lang;
  recognition.continuous = true;
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    const last = event.results?.[event.results.length - 1];
    const transcript = last?.[0]?.transcript?.trim();
    if (transcript) onResult?.(transcript);
  };

  recognition.onerror = (e) => {
    console.error('SpeechRecognition error:', e.error);
  };

  recognition.onend = () => {
    // Automatically restart if the call is still active
    if (isCallActiveRef?.current) {
      try {
        recognition.start();
      } catch {
        // Ignore already-started race errors
      }
    }
  };

  return recognition;
}
