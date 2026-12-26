"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createOrbScene, type OrbSceneApi } from "@/lib/orbScene";
import { HandTracker, type TrackerStatus } from "@/lib/handTracker";

type CameraState = "off" | "starting" | "on" | "error";

const MODE_LABEL: Record<TrackerStatus["mode"], string> = {
  idle: "STANDBY",
  spin: "SPIN",
  zoom: "ZOOM",
};

export default function JarvisOrb() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<OrbSceneApi | null>(null);
  const trackerRef = useRef<HandTracker | null>(null);
  const recognitionRef = useRef<any>(null);

  const [camera, setCamera] = useState<CameraState>("off");
  const [status, setStatus] = useState<TrackerStatus>({ hands: 0, mode: "idle" });
  const [error, setError] = useState<string | null>(null);

  const [isListening, setIsListening] = useState(false);
  // Ref to track if voice should be active, so onend can read it
  const isVoiceActiveRef = useRef(false);
  // Ref to track if we are currently speaking TTS (so we don't listen to ourselves)
  const isSpeakingRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const scene = createOrbScene(container);
    sceneRef.current = scene;
    return () => {
      trackerRef.current?.stop();
      trackerRef.current = null;
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false; // We will manually restart it in onend
        recognition.interimResults = false;
        recognition.lang = "en-US";

        recognition.onresult = async (event: any) => {
          const text = event.results[0][0].transcript;
          console.log("Recognized:", text);
          
          try {
            const res = await fetch('/api/command', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ command: text })
            });
            const data = await res.json();
            
            if (data.response) {
              if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                isSpeakingRef.current = true;
                
                // Stop listening while speaking to avoid hearing itself
                if (isVoiceActiveRef.current) {
                  recognition.stop();
                }

                const utterance = new SpeechSynthesisUtterance(data.response);
                utterance.rate = 1.0;
                utterance.pitch = 0.9;
                
                utterance.onend = () => {
                  isSpeakingRef.current = false;
                  // Restart listening if it's supposed to be active
                  if (isVoiceActiveRef.current) {
                    try { recognition.start(); } catch (e) {}
                  }
                };
                
                window.speechSynthesis.speak(utterance);
              }
            }
          } catch (e) {
            console.error("Failed to send command", e);
          }
        };

        recognition.onerror = (event: any) => {
          // 'no-speech' is common and harmless in continuous mode, don't show error
          if (event.error !== 'no-speech') {
            console.error("Speech recognition error", event.error);
            setError(`VOICE ERROR: ${event.error}`);
            setTimeout(() => setError(null), 3000);
          }
        };

        recognition.onend = () => {
          // If we should be listening, and we are not speaking, restart it
          if (isVoiceActiveRef.current && !isSpeakingRef.current) {
            try {
              recognition.start();
            } catch (e) {
              console.error("Failed to restart recognition in onend", e);
            }
          } else if (!isVoiceActiveRef.current) {
            setIsListening(false);
          }
        };

        recognitionRef.current = recognition;
      }
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) {
      setError("VOICE NOT SUPPORTED IN BROWSER");
      setTimeout(() => setError(null), 3000);
      return;
    }
    
    if (isVoiceActiveRef.current) {
      isVoiceActiveRef.current = false;
      setIsListening(false);
      recognitionRef.current.stop();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      isVoiceActiveRef.current = true;
      setIsListening(true);
      setError(null);
      isSpeakingRef.current = false;
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error("Voice start error", e);
      }
    }
  }, []);


  const stopGestures = useCallback(() => {
    trackerRef.current?.stop();
    trackerRef.current = null;
    setCamera("off");
    setStatus({ hands: 0, mode: "idle" });
  }, []);

  const startGestures = useCallback(async () => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!video || !overlay || trackerRef.current) return;

    setCamera("starting");
    setError(null);

    const tracker = new HandTracker(video, overlay, {
      onRotate: (dt, dp) => sceneRef.current?.rotateBy(dt, dp),
      onZoom: (factor) => sceneRef.current?.zoomBy(factor),
      onStatus: setStatus,
    });
    trackerRef.current = tracker;

    try {
      if (await tracker.start()) setCamera("on");
    } catch (err) {
      tracker.stop();
      // Turned off (and maybe on again) while starting: not this run's state to change
      if (trackerRef.current !== tracker) return;
      console.error("Hand tracking initialization error:", err);
      trackerRef.current = null;
      setCamera("error");
      const message = err instanceof Error ? err.message : String(err);
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "CAMERA ACCESS DENIED"
          : `TRACKING INIT FAILED (${message})`,
      );
    }
  }, []);

  const toggleGestures = useCallback(() => {
    if (trackerRef.current) stopGestures();
    else void startGestures();
  }, [startGestures, stopGestures]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case "+":
        case "=":
          sceneRef.current?.zoomIn();
          break;
        case "-":
        case "_":
          sceneRef.current?.zoomOut();
          break;
        case "r":
        case "R":
          sceneRef.current?.resetView();
          break;
        case "g":
        case "G":
          toggleGestures();
          break;
        case "v":
        case "V":
          toggleListening();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleGestures, toggleListening]);

  const cameraOn = camera === "on";

  return (
    <>
      <div ref={containerRef} className="orb-root" />

      <div className="overlay-vignette" />
      <div className="overlay-grain" />
      <div className="overlay-scanlines" />

      {/* Cyber Header */}
      <div className="hud hud-header">
        <div className="hud-brand">
          <div className="hud-title">ULTRON <span className="hud-badge">v2.0</span></div>
          <div className="hud-subtitle">HOLOGRAPHIC AI INTERFACE // MASSNA BUILDS</div>
        </div>
        <div className="hud-status">
          <span className={`status-dot ${isListening ? "listening" : cameraOn ? "active" : ""}`} />
          <span>{isListening ? "VOICE RECOGNITION ACTIVE" : cameraOn ? "GESTURE TRACKING ACTIVE" : "CORE SYSTEM STANDBY"}</span>
        </div>
      </div>

      {/* Audio Spectrum Bar Visualizer when listening */}
      {isListening && (
        <div className="hud hud-audio-wave">
          <div className="wave-bar bar1" />
          <div className="wave-bar bar2" />
          <div className="wave-bar bar3" />
          <div className="wave-bar bar4" />
          <div className="wave-bar bar5" />
        </div>
      )}

      {/* Controls Hint */}
      <div className="hud hud-hint">
        <div>
          <span className="key">DRAG</span> spin&nbsp;&nbsp;
          <span className="key">SCROLL</span> zoom
        </div>
        {cameraOn ? (
          <div>
            <span className="key">PINCH + MOVE</span> spin&nbsp;&nbsp;
            <span className="key">PINCH BOTH HANDS ± SPREAD</span> zoom
          </div>
        ) : (
          <div>
            <span className="key">G</span> hand gestures&nbsp;&nbsp;
            <span className="key">V</span> voice mode&nbsp;&nbsp;
            <span className="key">R</span> reset view&nbsp;&nbsp;
            <span className="key">+/−</span> zoom
          </div>
        )}
      </div>

      {/* Interactive Controls & Camera Feed */}
      <div className="hud hud-controls">
        <div className={`camera-panel${cameraOn ? " visible" : ""}`}>
          <div className="camera-frame-corner top-left" />
          <div className="camera-frame-corner top-right" />
          <div className="camera-frame-corner bottom-left" />
          <div className="camera-frame-corner bottom-right" />
          <video ref={videoRef} muted playsInline className="camera-video" />
          <canvas ref={overlayRef} width={208} height={156} className="camera-overlay" />
          <div className="camera-status">
            {status.hands > 0
              ? `${status.hands} HAND${status.hands > 1 ? "S" : ""} DETECTED · ${MODE_LABEL[status.mode]}`
              : "POSITION HANDS IN FRAME"}
          </div>
        </div>

        {error && <div className="hud-error">⚡ {error}</div>}

        <div className="hud-row">
          <button
            type="button"
            className="hud-btn"
            aria-pressed={cameraOn}
            onClick={toggleGestures}
            disabled={camera === "starting"}
          >
            {camera === "starting" ? "INITIALIZING…" : cameraOn ? "GESTURES ON" : "GESTURES OFF"}
          </button>
          
          <button
            type="button"
            className={`hud-btn ${isListening ? "pulse-btn" : ""}`}
            aria-pressed={isListening}
            onClick={toggleListening}
          >
            {isListening ? "LISTENING..." : "VOICE ON"}
          </button>
        </div>
        <div className="hud-row">
          <button type="button" className="hud-btn" onClick={() => sceneRef.current?.zoomIn()} aria-label="Zoom in">
            +
          </button>
          <button type="button" className="hud-btn" onClick={() => sceneRef.current?.zoomOut()} aria-label="Zoom out">
            −
          </button>
          <button type="button" className="hud-btn" onClick={() => sceneRef.current?.resetView()}>
            RESET
          </button>
        </div>
      </div>
    </>
  );
}
