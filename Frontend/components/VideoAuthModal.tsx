'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { hashVideo } from '@/lib/hashVideo';

const WORDS = ['sol', 'luz', 'mar', 'casa', 'nube', 'eco', 'lima', 'puro', 'alto', 'bajo', 'paz', 'faro', 'viva', 'onda', 'nova', 'nexo', 'ruta', 'claro', 'orbe', 'alma'];

type VideoAuthModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: { videoBlob: Blob; videoHash: string; word: string }) => void;
};

// Tipo para SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function VideoAuthModal({ isOpen, onClose, onConfirm }: VideoAuthModalProps) {
  const [word, setWord] = useState<string>('');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [videoHash, setVideoHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [recognizedText, setRecognizedText] = useState<string>('');
  const [wordValidated, setWordValidated] = useState<boolean | null>(null);
  const [isListening, setIsListening] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStream(null);
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        recognitionRef.current.abort();
      } catch (e) {
        // Ignorar errores al detener
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  // Inicializar palabra aleatoria solo en el cliente
  useEffect(() => {
    if (typeof window !== 'undefined' && !word) {
      setWord(WORDS[Math.floor(Math.random() * WORDS.length)]);
    }
  }, [word]);

  // Inicializar cámara cuando se abre el modal
  useEffect(() => {
    if (!isOpen) {
      stopStream();
      stopRecognition();
      resetState();
      return;
    }

    // Reiniciar palabra cuando se abre el modal
    if (typeof window !== 'undefined') {
      setWord(WORDS[Math.floor(Math.random() * WORDS.length)]);
    }

    startCamera();
    return () => {
      stopStream();
      stopRecognition();
    };
  }, [isOpen, stopStream, stopRecognition]);

  // Actualizar video preview cuando hay stream
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const startCamera = async () => {
    try {
      setError(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true,
      });
      streamRef.current = mediaStream;
      setStream(mediaStream);
    } catch (err) {
      console.error('Error al acceder a la cámara:', err);
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setError('Permiso de cámara denegado. Por favor, permite el acceso a la cámara.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setError('No se encontró ninguna cámara. Por favor, conecta una cámara y recarga la página.');
        } else {
          setError('Error al acceder a la cámara. Por favor, intenta nuevamente.');
        }
      } else {
        setError('Error desconocido al acceder a la cámara.');
      }
    }
  };

  const initializeSpeechRecognition = () => {
    // Verificar si SpeechRecognition está disponible
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.warn('SpeechRecognition no está disponible en este navegador');
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'es-ES'; // Español

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript.toLowerCase().trim();
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript + ' ';
        }
      }

      const allText = (finalTranscript + interimTranscript).trim().toLowerCase();
      setRecognizedText(allText);

      // Validar si la palabra está en el texto reconocido (búsqueda más flexible)
      const wordLower = word.toLowerCase().trim();
      const wordsInText = allText.split(/\s+|\.|,|;|:/).map(w => w.trim().replace(/[.,;:!?]/g, '')).filter(w => w.length > 0);
      
      // Buscar la palabra exacta o como parte del texto
      const foundWord = wordsInText.some(w => w === wordLower) || 
                        allText.includes(wordLower) || 
                        allText.split(/\s+/).some(w => w.replace(/[.,;:!?]/g, '') === wordLower);
      
      if (foundWord) {
        setWordValidated(true);
        setError(null); // Limpiar errores anteriores
        stopRecognition();
      } else if (allText.length > 10 && wordValidated === null) {
        // Si hay mucho texto pero no se encontró la palabra, marcar como no validado
        // pero no detener el reconocimiento todavía (puede aparecer después)
        setWordValidated(null);
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Error en reconocimiento de voz:', event.error);
      if (event.error === 'no-speech') {
        // Silenciar error de no-speech, es común
        return;
      }
      if (event.error !== 'aborted') {
        setError(`Error en reconocimiento de voz: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      // Si la grabación sigue activa, reintentar reconocimiento
      if (recording && !wordValidated) {
        try {
          recognition.start();
          setIsListening(true);
        } catch (e) {
          // Ya está iniciado o hay error
        }
      }
    };

    return recognition;
  };

  const resetState = () => {
    setRecording(false);
    setRecordedBlob(null);
    setVideoHash(null);
    setError(null);
    setProcessing(false);
    setRecognizedText('');
    setWordValidated(null);
    setIsListening(false);
    chunksRef.current = [];
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        recognitionRef.current.abort();
      } catch (e) {
        // Ignorar
      }
      recognitionRef.current = null;
    }
  };

  const startRecording = () => {
    if (!streamRef.current) {
      setError('No hay stream de video disponible.');
      return;
    }

    try {
      chunksRef.current = [];
      
      // Iniciar reconocimiento de voz
      const recognition = initializeSpeechRecognition();
      if (recognition) {
        recognitionRef.current = recognition;
        try {
          recognition.start();
          setIsListening(true);
        } catch (e) {
          console.warn('No se pudo iniciar reconocimiento de voz:', e);
        }
      }

      const mediaRecorder = new MediaRecorder(streamRef.current, {
        mimeType: 'video/webm;codecs=vp8,opus',
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stopRecognition();
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        
        // Validar palabra - verificar si no fue validada en tiempo real
        let isWordValid = wordValidated === true;
        
        if (!isWordValid && recognizedText) {
          // Intentar validar con el texto reconocido final (búsqueda más flexible)
          const finalText = recognizedText.toLowerCase().trim();
          const wordLower = word.toLowerCase().trim();
          
          // Búsqueda flexible: palabra exacta, como parte del texto, o en palabras separadas
          const wordsInText = finalText.split(/\s+|\.|,|;|:/).map(w => w.trim().replace(/[.,;:!?]/g, '')).filter(w => w.length > 0);
          const foundWord = wordsInText.some(w => w === wordLower) || 
                          finalText.includes(wordLower) || 
                          finalText.split(/\s+/).some(w => w.replace(/[.,;:!?]/g, '') === wordLower);
          
          if (foundWord) {
            isWordValid = true;
            setWordValidated(true);
            setError(null); // Limpiar errores anteriores
          } else {
            // Si no se encontró, mostrar error pero seguir procesando el video
            setError('Palabra incorrecta, intentelo nuevamente');
            setWordValidated(false);
          }
        }

        // Procesar el video independientemente de la validación
        setRecordedBlob(blob);
        setProcessing(true);
        try {
          const hash = await hashVideo(blob);
          setVideoHash(hash);
          setProcessing(false);
          
          // Si aún no está validado, intentar una última validación
          if (!isWordValid && recognizedText) {
            const finalText = recognizedText.toLowerCase().trim();
            const wordLower = word.toLowerCase().trim();
            const wordsInText = finalText.split(/\s+|\.|,|;|:/).map(w => w.trim().replace(/[.,;:!?]/g, '')).filter(w => w.length > 0);
            const foundWord = wordsInText.some(w => w === wordLower) || 
                            finalText.includes(wordLower);
            
            if (foundWord) {
              setWordValidated(true);
              setError(null);
            }
          }
        } catch (err) {
          console.error('Error al generar hash:', err);
          setError('Error al procesar el video. Por favor, intenta nuevamente.');
          setProcessing(false);
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setRecording(true);
      setError(null);
      setRecognizedText('');
      setWordValidated(null);
    } catch (err) {
      console.error('Error al iniciar grabación:', err);
      setError('Error al iniciar la grabación. Por favor, intenta nuevamente.');
    }
  };

  const stopRecording = () => {
    stopRecognition();
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleRetry = () => {
    resetState();
    if (!stream) {
      startCamera();
    }
  };

  const handleConfirm = () => {
    if (recordedBlob && videoHash) {
      // Verificar una última vez si la palabra fue validada
      let canConfirm = wordValidated === true;
      
      // Si hay texto reconocido pero aún no está validado, intentar validar una última vez
      if (!canConfirm && recognizedText && recognizedText.trim().length > 0) {
        const finalText = recognizedText.toLowerCase().trim();
        const wordLower = word.toLowerCase().trim();
        
        // Búsqueda flexible: palabra exacta, en palabras separadas, o como parte del texto
        const wordsInText = finalText.split(/\s+|\.|,|;|:/).map(w => w.trim().replace(/[.,;:!?]/g, '')).filter(w => w.length > 0);
        const foundWord = wordsInText.some(w => w === wordLower) || 
                        finalText.includes(wordLower) || 
                        finalText.split(/\s+/).some(w => w.replace(/[.,;:!?]/g, '') === wordLower);
        
        if (foundWord) {
          setWordValidated(true);
          setError(null);
          canConfirm = true;
        } else {
          // Si la palabra no se encontró en el texto reconocido, mostrar error pero permitir confirmar
          setError('Palabra incorrecta, intentelo nuevamente');
          setWordValidated(false);
          // No permitir confirmar si la palabra no es correcta
          return;
        }
      }
      
      // Si no hay texto reconocido (reconocimiento no disponible), permitir confirmar
      if (!canConfirm && (!recognizedText || recognizedText.trim().length === 0)) {
        console.warn('No se pudo reconocer la palabra (reconocimiento no disponible), pero se permite confirmar el video');
        // Permitir confirmar si no hay reconocimiento disponible
        canConfirm = true;
      }
      
      // Solo confirmar si la palabra fue validada o si no hay reconocimiento disponible
      if (canConfirm) {
        onConfirm({
          videoBlob: recordedBlob,
          videoHash,
          word,
        });
        stopStream();
        stopRecognition();
        resetState();
        onClose();
      } else {
        setError('Palabra incorrecta, intentelo nuevamente');
      }
    } else if (!videoHash) {
      setError('Por favor, espera a que se procese el video.');
    } else {
      setError('No hay video grabado. Por favor, graba un video primero.');
    }
  };

  const handleClose = () => {
    stopStream();
    stopRecognition();
    resetState();
    onClose();
  };

  // No renderizar hasta que la palabra esté inicializada (evitar hidratación)
  if (!isOpen) return null;
  
  // Asegurar que la palabra esté inicializada antes de renderizar
  if (typeof window !== 'undefined' && !word) {
    return null;
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.85)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      {/* Fondo con degradado nuevo */}
      <div 
        className="absolute inset-0 bg-gradient-to-br from-indigo-900/30 via-purple-800/30 to-pink-700/30 backdrop-blur-md"
        style={{ zIndex: -1 }}
      />

      <div className="relative bg-gradient-to-br from-indigo-50 via-purple-50/80 to-pink-50/60 rounded-3xl shadow-2xl w-full max-w-lg mx-auto my-auto flex flex-col gap-5 sm:gap-6 p-5 sm:p-6 border-2 border-indigo-200/50 backdrop-blur-xl animate-fade-in-up">
        {/* Botón cerrar */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/90 hover:bg-white text-indigo-600 hover:text-indigo-900 transition-all duration-300 hover:scale-110 shadow-md"
          aria-label="Cerrar modal"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <div className="space-y-2 pr-8">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse"></div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Verificación humana
            </h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600">
            Graba un video diciendo <strong className="text-indigo-700">la palabra que aparece abajo</strong>
          </p>
        </div>

        {/* Palabra aleatoria con diseño mejorado */}
        <div className="flex justify-center animate-fade-in-up">
          <div className="relative bg-gradient-to-br from-indigo-200 via-purple-200 to-pink-200 border-3 border-indigo-400/60 rounded-2xl px-8 sm:px-12 py-6 sm:py-8 shadow-xl animate-pulse-glow hover:scale-105 transition-transform duration-300">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer rounded-2xl"></div>
            <p className="relative text-5xl sm:text-6xl font-black text-indigo-800 uppercase tracking-widest text-center drop-shadow-lg animate-bounce-slow">
              {word}
            </p>
          </div>
        </div>

        {/* Indicador de reconocimiento de voz */}
        {isListening && (
          <div className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-100 to-cyan-100 border-2 border-blue-300 px-4 py-3 animate-fade-in shadow-md hover:shadow-lg transition-all duration-300">
            <svg className="w-5 h-5 text-blue-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
            <span className="text-sm font-semibold text-blue-700">Escuchando... Di la palabra: <strong className="text-blue-900">{word}</strong></span>
          </div>
        )}

        {/* Texto reconocido */}
        {recognizedText && recording && (
          <div className="rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 border-2 border-slate-300 px-4 py-3 shadow-md animate-slide-up hover:shadow-lg transition-all duration-300">
            <p className="text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wide">Texto reconocido:</p>
            <p className="text-sm text-slate-800 italic font-medium">&ldquo;{recognizedText}&rdquo;</p>
          </div>
        )}

        {/* Error de validación de palabra */}
        {wordValidated === false && error && (
          <div className="flex items-center gap-3 rounded-xl border-2 border-red-400 bg-gradient-to-r from-red-50 to-rose-50 px-4 py-3 animate-fade-in shadow-md hover:shadow-lg transition-all duration-300">
            <svg className="w-6 h-6 text-red-600 flex-shrink-0 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm font-semibold text-red-700">{error}</p>
          </div>
        )}

        {/* Mensaje de palabra validada */}
        {wordValidated === true && (
          <div className="flex items-center gap-3 rounded-xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 to-green-50 px-4 py-3 animate-fade-in shadow-md">
            <svg className="w-6 h-6 text-emerald-600 flex-shrink-0 animate-bounce-in" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm font-semibold text-emerald-700">¡Palabra &ldquo;{word}&rdquo; validada correctamente! ✓</p>
          </div>
        )}

        {/* Video preview con mejor diseño */}
        <div className="relative bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 rounded-2xl overflow-hidden aspect-video shadow-2xl border-3 border-indigo-400/30">
          {stream && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          )}
          {!stream && !error && (
            <div className="flex flex-col items-center justify-center h-full text-slate-300 gap-3">
              <svg className="animate-spin h-10 w-10 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <p className="text-sm">Cargando cámara...</p>
            </div>
          )}
          {error && !wordValidated && (
            <div className="flex flex-col items-center justify-center h-full text-red-300 p-4 text-center gap-3">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}
          {recording && (
            <div className="absolute top-4 left-4 flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-600 backdrop-blur-sm text-white px-4 py-2 rounded-full text-xs font-bold animate-pulse shadow-xl border-2 border-white/30 z-10">
              <div className="h-3 w-3 rounded-full bg-white animate-pulse shadow-lg shadow-white/50"></div>
              <span className="tracking-wider">GRABANDO</span>
            </div>
          )}
          
          {wordValidated === true && recordedBlob && (
            <div className="absolute top-4 right-4 flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-green-600 backdrop-blur-sm text-white px-4 py-2 rounded-full text-xs font-bold animate-bounce-in shadow-xl border-2 border-white/30 z-10">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="tracking-wider">VÁLIDA</span>
            </div>
          )}
        </div>

        {/* Hash generado con mejor diseño */}
        {videoHash && (
          <div className={`rounded-xl border-2 p-4 animate-fade-in shadow-md ${
            wordValidated === true 
              ? 'border-emerald-400 bg-gradient-to-br from-emerald-50 via-green-50 to-teal-50'
              : wordValidated === false
              ? 'border-amber-400 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50'
              : 'border-blue-400 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              {wordValidated === true ? (
                <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : wordValidated === false ? (
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              <p className={`text-xs font-semibold uppercase tracking-wide ${
                wordValidated === true ? 'text-emerald-700' : wordValidated === false ? 'text-amber-700' : 'text-blue-700'
              }`}>
                {wordValidated === true ? 'Hash generado' : wordValidated === false ? 'Validación pendiente' : 'Hash generado'}
              </p>
            </div>
            <p className={`text-xs font-mono break-all bg-white/70 px-3 py-2 rounded-lg ${
              wordValidated === true ? 'text-emerald-900' : wordValidated === false ? 'text-amber-900' : 'text-blue-900'
            }`}>{videoHash}</p>
          </div>
        )}

        {/* Vista previa del video grabado */}
        {recordedBlob && videoHash && (
          <div className="relative bg-indigo-900 rounded-2xl overflow-hidden aspect-video shadow-xl border-2 border-indigo-400/30 animate-fade-in">
            <video
              src={URL.createObjectURL(recordedBlob)}
              controls
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Botones con mejor diseño */}
        <div className="flex flex-col gap-3 sm:gap-4 pt-2">
          {/* Estado: No grabando, sin video grabado */}
          {!recording && !recordedBlob && (
            <button
              onClick={startRecording}
              disabled={!stream || !!error}
              className="group relative inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-8 py-4 text-sm font-semibold text-white shadow-lg transition-all duration-400 hover:shadow-xl hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:hover:scale-100 overflow-hidden"
              style={{ backgroundSize: '200% 200%' }}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span>Iniciar grabación</span>
            </button>
          )}

          {/* Estado: Grabando */}
          {recording && (
            <button
              onClick={stopRecording}
              className="group relative inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-red-600 via-rose-600 to-red-600 px-8 py-4 text-sm font-semibold text-white shadow-lg transition-all duration-400 hover:shadow-xl hover:scale-105 active:scale-95 overflow-hidden animate-pulse-glow"
              style={{ backgroundSize: '200% 200%' }}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
              <span>Detener grabación</span>
            </button>
          )}

          {/* Estado: Procesando video */}
          {recordedBlob && !videoHash && processing && (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl bg-gradient-to-br from-indigo-100 to-purple-100 p-6 border border-indigo-200">
              <svg className="animate-spin h-8 w-8 text-indigo-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p className="text-sm font-medium text-indigo-700">Procesando video...</p>
              <p className="text-xs text-indigo-500">Generando hash SHA-256</p>
            </div>
          )}

          {/* Estado: Video grabado y hash generado - BOTONES DE CONFIRMAR Y REINTENTAR */}
          {recordedBlob && videoHash && !processing && (
            <div className="flex flex-col sm:flex-row gap-3 animate-fade-in">
              <button
                onClick={handleRetry}
                className="flex-1 group inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-slate-300 to-slate-400 px-6 py-4 text-sm font-semibold text-slate-800 shadow-md transition-all duration-300 hover:from-slate-400 hover:to-slate-500 hover:shadow-lg hover:scale-105 active:scale-95"
              >
                <svg className="w-5 h-5 transition-transform group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Reintentar</span>
              </button>
              <button
                onClick={handleConfirm}
                disabled={wordValidated === false && !!recognizedText && recognizedText.trim().length > 0}
                className={`flex-1 group relative inline-flex items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-semibold text-white shadow-lg transition-all duration-400 hover:shadow-xl hover:scale-105 active:scale-95 overflow-hidden btn-ripple ${
                  wordValidated === true 
                    ? 'bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 animate-pulse-glow cursor-pointer' 
                    : wordValidated === false && recognizedText
                    ? 'bg-gradient-to-r from-slate-400 to-slate-500 cursor-not-allowed opacity-60'
                    : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 cursor-pointer'
                }`}
                style={{ backgroundSize: '200% 200%' }}
              >
                {wordValidated === true ? (
                  <>
                    <svg className="w-5 h-5 transition-transform group-hover:scale-110 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="font-bold">✓ Confirmar Validación</span>
                  </>
                ) : wordValidated === false && recognizedText ? (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span className="font-bold">Palabra incorrecta</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 transition-transform group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="font-bold">
                      {recognizedText ? 'Confirmar (Palabra detectada)' : 'Confirmar video'}
                    </span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Botón cancelar - siempre visible cuando no hay grabación activa */}
          {!recording && (
            <button
              onClick={handleClose}
              className="inline-flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm border-2 border-indigo-200 px-6 py-3 text-sm font-semibold text-indigo-700 transition-all duration-300 hover:bg-white hover:border-indigo-300 hover:text-indigo-900 hover:shadow-md hover:scale-105 active:scale-95"
            >
              <span>Cancelar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
