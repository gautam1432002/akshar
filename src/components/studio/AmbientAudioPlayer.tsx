"use client";

import React, { useEffect, useRef, useState } from "react";
import { Music, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { AMBIENT_TRACKS } from "@/config/backgrounds";

interface AmbientAudioPlayerProps {
  narrationUrl?: string;
  backgroundMusicId?: string;
  backgroundMusicUrl?: string;
}

export function AmbientAudioPlayer({
  narrationUrl,
  backgroundMusicId,
  backgroundMusicUrl,
}: AmbientAudioPlayerProps) {
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [volume, setVolume] = useState(0.25);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const customAudioRef = useRef<HTMLAudioElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const track = AMBIENT_TRACKS.find((t) => t.id === backgroundMusicId);
  const hasAmbient = Boolean(
    (backgroundMusicId && backgroundMusicId !== "none") || backgroundMusicUrl
  );

  // HTML5 Canvas ambient soundscape ribbon visualizer
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const renderWave = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const bars = 16;
      const gap = width / bars;
      for (let i = 0; i < bars; i++) {
        const amp = ambientPlaying
          ? (0.28 + 0.65 * Math.abs(Math.sin(phase + i * 0.55))) * Math.max(0.25, volume)
          : 0.14;
        const barH = Math.max(3, amp * (height - 4));
        const x = i * gap + gap * 0.25;
        const y = (height - barH) / 2;

        ctx.fillStyle = ambientPlaying
          ? "rgba(180, 76, 46, 0.82)"
          : "rgba(120, 113, 108, 0.35)";
        ctx.beginPath();
        ctx.roundRect(x, y, Math.max(2, gap * 0.45), barH, 2);
        ctx.fill();
      }

      if (ambientPlaying) {
        phase += 0.08;
        rafId = requestAnimationFrame(renderWave);
      }
    };

    renderWave();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [ambientPlaying, volume]);

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
      if (customAudioRef.current) {
        customAudioRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = volume * 0.35;
    }
    if (customAudioRef.current) {
      customAudioRef.current.volume = volume;
    }
  }, [volume]);

  const stopAmbient = () => {
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
      gainRef.current = null;
    }
    if (customAudioRef.current) {
      customAudioRef.current.pause();
    }
    setAmbientPlaying(false);
  };

  const toggleAmbient = async () => {
    if (ambientPlaying) {
      stopAmbient();
      return;
    }

    if (backgroundMusicUrl) {
      if (!customAudioRef.current) {
        customAudioRef.current = new Audio(backgroundMusicUrl);
        customAudioRef.current.loop = true;
      }
      customAudioRef.current.volume = volume;
      await customAudioRef.current.play();
      setAmbientPlaying(true);
      return;
    }

    // Gentle Web Audio API procedural ambience for preset tracks
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = volume * 0.35;
    masterGain.connect(ctx.destination);

    if (backgroundMusicId === "monsoon-rain") {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = data[i];
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 650;
      noise.connect(filter);
      filter.connect(masterGain);
      noise.start();
    } else {
      // Warm harmonic drone (tanpura / study pad)
      const freqs =
        backgroundMusicId === "tanpura-drone" ? [146.83, 220, 293.66] : [174.61, 220, 261.63];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.value = f;
        oscGain.gain.value = idx === 0 ? 0.25 : 0.1;
        osc.connect(oscGain);
        oscGain.connect(masterGain);
        osc.start();
      });
    }

    ctxRef.current = ctx;
    gainRef.current = masterGain;
    setAmbientPlaying(true);
  };

  if (!narrationUrl && !hasAmbient) return null;

  return (
    <div className="my-6 flex flex-col gap-3 rounded-2xl border border-border-warm bg-paper-elevated/90 p-4 sm:flex-row sm:items-center sm:justify-between">
      {narrationUrl && (
        <div className="flex-1">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-ink-muted">
            <Volume2 className="h-3.5 w-3.5 text-accent" />
            <span>Author Audio Narration</span>
          </div>
          <audio controls src={narrationUrl} className="h-9 w-full" />
        </div>
      )}

      {hasAmbient && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-paper px-3.5 py-2">
          <button
            type="button"
            onClick={toggleAmbient}
            className="inline-flex items-center gap-2 text-xs font-medium text-ink hover:text-accent"
          >
            {ambientPlaying ? (
              <Pause className="h-4 w-4 text-accent" />
            ) : (
              <Play className="h-4 w-4 text-accent" />
            )}
            <Music className="h-3.5 w-3.5 text-ink-muted" />
            <span>
              {backgroundMusicUrl
                ? "Background score"
                : track?.label || "Ambient soundscape"}
            </span>
          </button>

          <canvas
            ref={waveCanvasRef}
            width={64}
            height={20}
            className="hidden h-5 w-16 sm:block"
            aria-hidden="true"
          />

          <div className="flex items-center gap-1.5">
            {volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5 text-ink-muted" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-ink-muted" />
            )}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Background music volume"
              className="w-16 accent-[#B44C2E]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
