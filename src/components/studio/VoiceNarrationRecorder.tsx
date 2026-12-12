"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Mic, Pause, Play, Square, Trash2 } from "lucide-react";
import { readFileAsDataUrl } from "@/lib/utils/fileReader";

interface VoiceNarrationRecorderProps {
  onAttachAudio: (fileOrBlob: File) => Promise<void> | void;
  disabled?: boolean;
}

/**
 * In-browser voice narration studio powered by MediaRecorder API + Web Audio API + HTML5 Canvas waveform.
 */
export function VoiceNarrationRecorder({
  onAttachAudio,
  disabled = false,
}: VoiceNarrationRecorderProps) {
  const [status, setStatus] = useState<"idle" | "recording" | "paused" | "recorded">("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [attaching, setAttaching] = useState(false);
  const [error, setError] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTracksAndAudio = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
      analyserRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopTracksAndAudio();
    };
  }, []);

  const drawIdleWave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(180, 76, 46, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
  };

  useEffect(() => {
    if (status === "idle") {
      drawIdleWave();
    }
  }, [status]);

  const startWaveformLoop = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      analyser.getByteTimeDomainData(dataArray);
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, "#b44c2e");
      grad.addColorStop(0.5, "#d4845a");
      grad.addColorStop(1, "#b44c2e");

      ctx.lineWidth = 2;
      ctx.strokeStyle = grad;
      ctx.beginPath();

      const sliceWidth = width / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * height) / 2;
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
        x += sliceWidth;
      }

      ctx.lineTo(width, height / 2);
      ctx.stroke();

      rafRef.current = requestAnimationFrame(draw);
    };

    draw();
  };

  const handleStartRecording = async () => {
    setError("");
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Voice recording (MediaRecorder API) is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setRecordedBlob(blob);
        try {
          const dataUrl = await readFileAsDataUrl(blob);
          setPreviewUrl(dataUrl);
        } catch {
          setPreviewUrl(URL.createObjectURL(blob));
        }
        setStatus("recorded");
        stopTracksAndAudio();
      };

      // Connect Web Audio AnalyserNode for HTML5 Canvas waveform
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        audioCtxRef.current = audioCtx;
        analyserRef.current = analyser;
      }

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setElapsedSec(0);
      setRecordedBlob(null);
      setPreviewUrl("");
      setStatus("recording");

      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);

      startWaveformLoop();
    } catch (err) {
      stopTracksAndAudio();
      setError(
        err instanceof Error
          ? err.message
          : "Microphone access denied. Allow mic permission to record narration."
      );
    }
  };

  const handleTogglePause = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (status === "recording" && rec.state === "recording") {
      rec.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setStatus("paused");
    } else if (status === "paused" && rec.state === "paused") {
      rec.resume();
      timerRef.current = setInterval(() => setElapsedSec((p) => p + 1), 1000);
      startWaveformLoop();
      setStatus("recording");
    }
  };

  const handleStopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
  };

  const handleDiscard = () => {
    setRecordedBlob(null);
    setPreviewUrl("");
    setElapsedSec(0);
    setStatus("idle");
  };

  const handleAttach = async () => {
    if (!recordedBlob) return;
    setAttaching(true);
    setError("");
    try {
      const ext = recordedBlob.type.includes("mp4") ? "m4a" : "webm";
      const file = new File([recordedBlob], `akshar-narration-${Date.now()}.${ext}`, {
        type: recordedBlob.type || "audio/webm",
      });
      await onAttachAudio(file);
      handleDiscard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not attach narration");
    } finally {
      setAttaching(false);
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  return (
    <div className="rounded-xl border border-border-warm bg-paper p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink">
          <Mic className="h-3.5 w-3.5 text-accent" />
          Record Voice Narration
        </span>
        {(status === "recording" || status === "paused") && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-accent">
            <span
              className={`h-2 w-2 rounded-full bg-accent ${
                status === "recording" ? "animate-pulse" : "opacity-40"
              }`}
            />
            {formatTimer(elapsedSec)}
          </span>
        )}
      </div>

      {/* HTML5 Canvas live waveform */}
      <canvas
        ref={canvasRef}
        width={260}
        height={44}
        className="mt-2 h-11 w-full rounded-lg border border-border-warm/60 bg-paper-elevated"
        aria-label="Live voice waveform"
      />

      {error && (
        <p className="mt-2 text-[11px] text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {status === "idle" && (
          <button
            type="button"
            disabled={disabled}
            onClick={handleStartRecording}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-accent-hover disabled:opacity-50"
          >
            <Mic className="h-3 w-3" />
            <span>Start mic</span>
          </button>
        )}

        {(status === "recording" || status === "paused") && (
          <>
            <button
              type="button"
              onClick={handleTogglePause}
              className="inline-flex items-center gap-1 rounded-full border border-border-warm bg-paper-elevated px-3 py-1 text-[11px] font-medium text-ink"
            >
              {status === "recording" ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>Resume</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleStopRecording}
              className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-[11px] font-medium text-white"
            >
              <Square className="h-3 w-3" />
              <span>Stop</span>
            </button>
          </>
        )}

        {status === "recorded" && previewUrl && (
          <div className="w-full space-y-2">
            <audio controls src={previewUrl} className="h-8 w-full" />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleDiscard}
                className="inline-flex items-center gap-1 text-[11px] text-red-700 hover:underline"
              >
                <Trash2 className="h-3 w-3" />
                <span>Discard</span>
              </button>
              <button
                type="button"
                disabled={attaching}
                onClick={handleAttach}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Check className="h-3 w-3" />
                <span>{attaching ? "Attaching…" : "Attach narration"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
