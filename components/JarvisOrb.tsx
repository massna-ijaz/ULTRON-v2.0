"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createOrbScene, type OrbSceneApi } from "@/lib/orbScene";
import type { HandTracker, TrackerStatus } from "@/lib/handTracker";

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
  const loadingTrackerRef = useRef(false);
  const recognitionRef = useRef<any>(null);

  const [camera, setCamera] = useState<CameraState>("off");
  const [status, setStatus] = useState<TrackerStatus>({ hands: 0, mode: "idle" });
  const [error, setError] = useState<string | null>(null);

  const [isListening, setIsListening] = useState(false);
  // Ref to track if voice should be active, so onend can read it
  const isVoiceActiveRef = useRef(false);
  // Ref to track if we are currently speaking TTS (so we don't listen to ourselves)
  const isSpeakingRef = useRef(false);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flashError = useCallback((message: string) => {
    clearTimeout(errorTimerRef.current);
    setError(message);
    errorTimerRef.current = setTimeout(() => setError(null), 4000);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let scene: OrbSceneApi;
    try {
      scene = createOrbScene(container);
    } catch (err) {
      console.error("3D scene could not start:", err);
      setError("3D VIEW NEEDS WEBGL");
      return;
    }
    sceneRef.current = scene;
    return () => {
      trackerRef.current?.stop();
      trackerRef.current = null;
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false; // We will manually restart it in onend
    recognition.interimResults = false;
    recognition.lang = "en-US";

    const listen = () => {
      if (!isVoiceActiveRef.current || isSpeakingRef.current) return;
      try {
        recognition.start();
      } catch {
        // Already running
      }
    };

    const speak = (text: string) => {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      isSpeakingRef.current = true;
      recognition.stop(); // Avoid hearing itself

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 0.9;
      // A failed utterance fires onerror and never onend
      utterance.onend = utterance.onerror = () => {
        isSpeakingRef.current = false;
        listen();
      };
      window.speechSynthesis.speak(utterance);
    };

    recognition.onresult = async (event: any) => {
      const text = event.results[0][0].transcript;
      try {
        const res = await fetch("/api/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ command: text }),
        });
        const data = await res.json();
        if (!isVoiceActiveRef.current) return; // Turned off while waiting

        if (data.error) flashError(`AI ERROR: ${data.error}`);
        else if (data.adbError) flashError(`PHONE ERROR: ${data.adbError}`);
        if (data.response) speak(data.response);
      } catch (e) {
        console.error("Failed to send command", e);
        flashError("AI ERROR: SERVER NOT REACHABLE");
      }
    };

    recognition.onerror = (event: any) => {
      // Both are part of normal use: silence, and our own stop()
      if (event.error === "no-speech" || event.error === "aborted") return;
      console.error("Speech recognition error", event.error);
      flashError(`VOICE ERROR: ${event.error}`);
      // Retrying cannot fix a blocked or missing microphone; onend would loop forever
      if (["not-allowed", "service-not-allowed", "audio-capture"].includes(event.error)) {
        isVoiceActiveRef.current = false;
      }
    };

    recognition.onend = () => {
      if (isVoiceActiveRef.current) listen();
      else setIsListening(false);
    };

    recognitionRef.current = recognition;
    return () => {
      isVoiceActiveRef.current = false;
      recognition.abort();
      window.speechSynthesis?.cancel();
      recognitionRef.current = null;
    };
  }, [flashError]);

  const toggleListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      flashError("VOICE NOT SUPPORTED IN BROWSER");
      return;
    }

    if (isVoiceActiveRef.current) {
      isVoiceActiveRef.current = false;
      setIsListening(false);
      recognition.stop();
      window.speechSynthesis?.cancel();
    } else {
      isVoiceActiveRef.current = true;
      isSpeakingRef.current = false;
      setIsListening(true);
      setError(null);
      try {
        recognition.start();
      } catch {
        // Still stopping: onend starts it again
      }
    }
  }, [flashError]);

  const stopGestures = useCallback(() => {
    trackerRef.current?.stop();
    trackerRef.current = null;
    setCamera("off");
    setStatus({ hands: 0, mode: "idle" });
  }, []);

  const startGestures = useCallback(async () => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!sceneRef.current || !video || !overlay) return;
    if (trackerRef.current || loadingTrackerRef.current) return;

    setCamera("starting");
    setError(null);

    // MediaPipe is only downloaded when gestures are first turned on
    loadingTrackerRef.current = true;
    const loaded = await import("@/lib/handTracker").catch(() => null);
    loadingTrackerRef.current = false;
    if (!sceneRef.current) return; // Page closed while loading
    if (!loaded) {
      setCamera("error");
      setError("TRACKING INIT FAILED (DOWNLOAD ERROR)");
      return;
    }

    const tracker = new loaded.HandTracker(video, overlay, {
      onRotate: (dt, dp) => sceneRef.current?.rotateBy(dt, dp),
      onZoom: (factor) => sceneRef.current?.zoomBy(factor),
      onStatus: setStatus,
    });
    trackerRef.current = tracker;

    try {
      if (await tracker.start()) setCamera("on");
    } catch (err) {
      // Already stopped, and maybe replaced by a newer run: leave its state alone
      if (trackerRef.current !== tracker) return;
      tracker.stop();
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
      // Leave browser shortcuts such as Ctrl+R and Ctrl+V alone
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.repeat && /^[gv]$/i.test(e.key)) return;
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
            {isListening ? "LISTENING..." : "VOICE OFF"}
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
