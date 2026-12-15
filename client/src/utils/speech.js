import { useEffect, useState } from 'react';

let currentKey = null;
const listeners = new Set();

function notify() {
  for (const listener of listeners) {
    listener(currentKey);
  }
}

export function stopSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  currentKey = null;
  notify();
}

export function toggleSpeech(key, text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  if (currentKey === key) {
    stopSpeech();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1;
  utterance.onend = () => {
    if (currentKey === key) {
      currentKey = null;
      notify();
    }
  };
  utterance.onerror = () => {
    if (currentKey === key) {
      currentKey = null;
      notify();
    }
  };

  currentKey = key;
  notify();
  window.speechSynthesis.speak(utterance);
}

export function useSpeech(key) {
  const [activeKey, setActiveKey] = useState(currentKey);

  useEffect(() => {
    listeners.add(setActiveKey);
    return () => {
      listeners.delete(setActiveKey);
      if (currentKey === key) {
        stopSpeech();
      }
    };
  }, [key]);

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  return {
    isSpeaking: activeKey === key,
    supported,
    toggle: (text) => toggleSpeech(key, text),
    stop: stopSpeech,
  };
}

export function getReadTime(article) {
  if (article?.readTimeMin) return article.readTimeMin;
  const text = `${article?.title || ''} ${article?.description || ''} ${article?.content || ''}`;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
