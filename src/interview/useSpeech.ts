import { useCallback, useEffect, useRef, useState } from 'react'

/** The parts of the browser's speech recognizer Solaris uses (TypeScript's DOM types leave the class out). */
interface Recognizer {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type RecognizerClass = new () => Recognizer

function recognizerClass(): RecognizerClass | null {
  const speechWindow = window as unknown as { SpeechRecognition?: RecognizerClass; webkitSpeechRecognition?: RecognizerClass }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

export function dictationSupported(): boolean {
  return recognizerClass() !== null
}

const ERROR_MESSAGES: Partial<Record<string, string>> = {
  'not-allowed': 'Solaris can’t use the microphone. Allow it from the icon in Chrome’s address bar, or type your answer.',
  'service-not-allowed': 'Solaris can’t use the microphone. Allow it from the icon in Chrome’s address bar, or type your answer.',
  'audio-capture': 'No microphone found. Plug one in, or type your answer.',
  network: 'Speech recognition needs an internet connection. Type your answer for now.',
}

/**
 * Turns speech into text while listening. Finished phrases go to `onPhrase`; the phrase still
 * being spoken is in `hearing`. Chrome stops listening after a pause, so it restarts until `stop`.
 */
export function useDictation(onPhrase: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [hearing, setHearing] = useState('')
  const [error, setError] = useState<string | null>(null)
  const recognizerRef = useRef<Recognizer | null>(null)
  const wantListeningRef = useRef(false)
  const onPhraseRef = useRef(onPhrase)

  useEffect(() => {
    onPhraseRef.current = onPhrase
  }, [onPhrase])

  /** Stops listening; the phrase being spoken still arrives at `onPhrase`. */
  const stop = useCallback(() => {
    wantListeningRef.current = false
    recognizerRef.current?.stop()
  }, [])

  /** Stops listening at once, dropping the phrase being spoken. */
  const cancel = useCallback(() => {
    wantListeningRef.current = false
    recognizerRef.current?.abort()
    setHearing('')
  }, [])

  const start = useCallback(() => {
    const Recognizer = recognizerClass()
    if (!Recognizer || wantListeningRef.current) return
    // Stop reading the question aloud, or the microphone would write it down as the answer.
    window.speechSynthesis?.cancel()

    const recognizer = new Recognizer()
    recognizer.continuous = true
    recognizer.interimResults = true
    recognizer.lang = 'en-US'
    recognizer.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          onPhraseRef.current(result[0].transcript.trim())
        } else {
          interim += result[0].transcript
        }
      }
      setHearing(interim.trim())
    }
    recognizer.onerror = (event) => {
      const message = ERROR_MESSAGES[event.error]
      if (message) {
        wantListeningRef.current = false
        setError(message)
      }
    }
    recognizer.onend = () => {
      if (wantListeningRef.current) {
        recognizer.start()
      } else {
        recognizerRef.current = null
        setListening(false)
        setHearing('')
      }
    }

    recognizerRef.current = recognizer
    wantListeningRef.current = true
    setError(null)
    setListening(true)
    recognizer.start()
  }, [])

  useEffect(
    () => () => {
      wantListeningRef.current = false
      recognizerRef.current?.abort()
    },
    [],
  )

  return { listening, hearing, error, start, stop, cancel }
}

/** Reads text aloud with the browser's voice, cutting off anything still being read. */
export function speak(text: string) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text))
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
