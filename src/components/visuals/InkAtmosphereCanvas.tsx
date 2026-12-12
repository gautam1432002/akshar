"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface InkAtmosphereCanvasProps {
  className?: string;
  variant?: "warm" | "dusk";
  intensity?: number;
}

const CAUSTIC_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

/**
 * Architectural sunlight-through-window caustics on warm alabaster paper.
 * Smooth, high-contrast, non-distracting luxury backdrop behind typography.
 */
const CAUSTIC_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uIntensity;
  uniform vec3 uBase;
  uniform vec3 uSun;
  uniform vec3 uWarmShadow;

  varying vec2 vUv;

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = vUv * aspect;
    vec2 m = uMouse * aspect;

    float t = uTime * 0.22;

    // Diagonal sunlit window beams drifting gently
    float diag = p.x * 0.65 + p.y * 0.85;
    float beam1 = sin(diag * 3.8 - t) * 0.5 + 0.5;
    float beam2 = sin(diag * 6.4 + t * 0.7 + cos(p.y * 2.2 - t * 0.4)) * 0.5 + 0.5;
    float caustic = pow(beam1 * 0.6 + beam2 * 0.4, 2.2);

    // Subtle soft shadow pocket at far edges for architectural depth
    float edgeVignette = smoothstep(0.0, 0.7, length(vUv - vec2(0.5, 0.35)));

    // Gentle cursor-warmed light halo
    float distM = length(p - m);
    float cursorHalo = exp(-distM * distM * 3.5);

    vec3 col = mix(uBase, uSun, caustic * 0.55 * uIntensity);
    col = mix(col, uWarmShadow, edgeVignette * 0.22);
    col = mix(col, uSun, cursorHalo * 0.32 * uIntensity);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const MOTES_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  attribute float aScale;
  attribute float aPhase;
  attribute vec3 aColor;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    vec3 pos = position;
    pos.y += sin(uTime * 0.32 + aPhase) * 0.14;
    pos.x += cos(uTime * 0.24 + aPhase * 1.1) * 0.12;
    pos.x += (uMouse.x - 0.5) * 0.18 * (aScale * 0.5);
    pos.y += (uMouse.y - 0.5) * 0.12 * (aScale * 0.5);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aScale * (28.0 / max(-mvPos.z, 0.8));
    vAlpha = 0.24 + 0.22 * sin(uTime * 0.75 + aPhase);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MOTES_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = pow(1.0 - d * 2.0, 2.4);
    gl_FragColor = vec4(vColor, soft * vAlpha);
  }
`;

/**
 * Three.js + WebGL + GLSL sunlit paper caustics & floating brass-gold dust motes.
 */
export function InkAtmosphereCanvas({
  className = "",
  variant = "warm",
  intensity = 1,
}: InkAtmosphereCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 15);
    camera.position.set(0, 0, 3.2);

    const mouseTarget = new THREE.Vector2(0.5, 0.5);
    const mouseCurrent = new THREE.Vector2(0.5, 0.5);

    const isDusk = variant === "dusk";

    const causticUniforms = {
      uTime: { value: 0 },
      uMouse: { value: mouseCurrent },
      uResolution: { value: new THREE.Vector2(width, height) },
      uIntensity: { value: intensity },
      uBase: { value: new THREE.Color(isDusk ? "#151720" : "#F7F4EE") },
      uSun: { value: new THREE.Color(isDusk ? "#2A2424" : "#FFFDF9") },
      uWarmShadow: { value: new THREE.Color(isDusk ? "#0E1017" : "#EDE5D6") },
    };

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({
      vertexShader: CAUSTIC_VERTEX_SHADER,
      fragmentShader: CAUSTIC_FRAGMENT_SHADER,
      uniforms: causticUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const quadMesh = new THREE.Mesh(quadGeo, quadMat);
    quadMesh.renderOrder = -1;
    scene.add(quadMesh);

    // Subtle sunlit dust motes (brass gold & muted bookcloth crimson)
    const palette = [
      new THREE.Color("#9A6B2F"),
      new THREE.Color("#C99E67"),
      new THREE.Color("#B83B24"),
    ];
    const moteCount = 32;
    const positions = new Float32Array(moteCount * 3);
    const scales = new Float32Array(moteCount);
    const phases = new Float32Array(moteCount);
    const colors = new Float32Array(moteCount * 3);

    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 4.6;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
      scales[i] = 1.0 + Math.random() * 1.8;
      phases[i] = Math.random() * Math.PI * 2;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const motesGeo = new THREE.BufferGeometry();
    motesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    motesGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    motesGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    motesGeo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));

    const motesMat = new THREE.ShaderMaterial({
      vertexShader: MOTES_VERTEX_SHADER,
      fragmentShader: MOTES_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: mouseCurrent },
      },
      transparent: true,
      depthWrite: false,
    });

    const motes = new THREE.Points(motesGeo, motesMat);
    scene.add(motes);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseTarget.x = THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      mouseTarget.y = THREE.MathUtils.clamp(
        1 - (e.clientY - rect.top) / rect.height,
        0,
        1
      );
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        renderer?.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        causticUniforms.uResolution.value.set(w, h);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();

    const renderLoop = () => {
      const elapsed = clock.getElapsedTime();
      mouseCurrent.lerp(mouseTarget, 0.05);
      causticUniforms.uTime.value = elapsed;
      motesMat.uniforms.uTime.value = elapsed;
      renderer?.render(scene, camera);
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderLoop);
      }
    };

    renderLoop();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      resizeObserver.disconnect();
      quadGeo.dispose();
      quadMat.dispose();
      motesGeo.dispose();
      motesMat.dispose();
      renderer?.dispose();
      if (renderer?.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant, intensity]);

  if (fallbackActive) {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none ${
          variant === "dusk"
            ? "bg-gradient-to-br from-[#151720] to-[#232024]"
            : "bg-gradient-to-br from-[#FFFDF9] via-[#F7F4EE] to-[#EDE5D6]"
        } ${className}`}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden ${className}`}
    />
  );
}
