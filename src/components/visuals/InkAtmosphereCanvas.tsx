"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface InkAtmosphereCanvasProps {
  className?: string;
  variant?: "warm" | "dusk";
  intensity?: number;
}

const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uIntensity;
  uniform vec3 uColorBase;
  uniform vec3 uColorWarm;
  uniform vec3 uColorInk;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = rot * p * 2.02;
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 st = (vUv - 0.5) * aspect;

    // Gentle cursor-reactive ink ripple
    vec2 mousePos = (uMouse - 0.5) * aspect;
    float mouseDist = length(st - mousePos);
    float mouseGlow = exp(-mouseDist * 3.4) * 0.22;

    float t = uTime * 0.08;
    vec2 q = vec2(
      fbm(st * 1.9 + vec2(t, t * 0.6)),
      fbm(st * 1.9 + vec2(5.2 - t * 0.4, 1.3 + t * 0.5))
    );
    float inkFlow = fbm(st * 2.2 + 1.15 * q + mouseGlow);

    // Subtle paper grain
    float grain = (hash(gl_FragCoord.xy + fract(uTime) * 10.0) - 0.5) * 0.028;

    vec3 col = mix(uColorBase, uColorWarm, smoothstep(0.25, 0.8, inkFlow));
    col = mix(col, uColorInk, smoothstep(0.58, 0.95, inkFlow + mouseGlow) * 0.35 * uIntensity);
    col += vec3(0.75, 0.44, 0.22) * mouseGlow * 0.32 * uIntensity;
    col += grain;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const PARTICLES_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  attribute float aScale;
  attribute float aPhase;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.35 + aPhase) * 0.09;
    pos.x += cos(uTime * 0.25 + aPhase * 1.3) * 0.06;
    pos.x += (uMouse.x - 0.5) * 0.08 * aScale;
    pos.y += (uMouse.y - 0.5) * 0.06 * aScale;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aScale * (18.0 / max(-mvPosition.z, 0.5));
    vAlpha = 0.28 + 0.32 * sin(uTime * 0.8 + aPhase);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLES_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  uniform vec3 uParticleColor;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, dist);
    gl_FragColor = vec4(uParticleColor, soft * max(vAlpha, 0.08));
  }
`;

/**
 * Interactive Three.js + WebGL + GLSL parchment ink-wash shader backdrop
 * with drifting ink-gold motes and cursor-reactive ripples.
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
        powerPreference: "low-power",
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
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 10);
    camera.position.z = 2.2;

    const mouseTarget = new THREE.Vector2(0.5, 0.5);
    const mouseCurrent = new THREE.Vector2(0.5, 0.5);

    const isDusk = variant === "dusk";
    const backdropUniforms = {
      uTime: { value: 0 },
      uMouse: { value: mouseCurrent },
      uResolution: { value: new THREE.Vector2(width, height) },
      uIntensity: { value: intensity },
      uColorBase: {
        value: new THREE.Color(isDusk ? "#211c19" : "#fffdf9"),
      },
      uColorWarm: {
        value: new THREE.Color(isDusk ? "#31241e" : "#f3e7d5"),
      },
      uColorInk: {
        value: new THREE.Color(isDusk ? "#b44c2e" : "#d4845a"),
      },
    };

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: BACKDROP_FRAGMENT_SHADER,
      uniforms: backdropUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const quadMesh = new THREE.Mesh(quadGeo, quadMat);
    quadMesh.renderOrder = -1;
    scene.add(quadMesh);

    // Floating ink & gold motes
    const particleCount = 48;
    const positions = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 3.4;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 1.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.7;
      scales[i] = 0.6 + Math.random() * 1.4;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particlesGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    particlesGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const particleUniforms = {
      uTime: { value: 0 },
      uMouse: { value: mouseCurrent },
      uParticleColor: {
        value: new THREE.Color(isDusk ? "#e4a873" : "#b44c2e"),
      },
    };

    const particlesMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLES_VERTEX_SHADER,
      fragmentShader: PARTICLES_FRAGMENT_SHADER,
      uniforms: particleUniforms,
      transparent: true,
      depthWrite: false,
    });

    const points = new THREE.Points(particlesGeo, particlesMat);
    scene.add(points);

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
        backdropUniforms.uResolution.value.set(w, h);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();

    const renderLoop = () => {
      const elapsed = clock.getElapsedTime();
      mouseCurrent.lerp(mouseTarget, 0.06);
      backdropUniforms.uTime.value = elapsed;
      particleUniforms.uTime.value = elapsed;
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
      particlesGeo.dispose();
      particlesMat.dispose();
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
            ? "bg-gradient-to-br from-[#211c19] via-[#2b201b] to-[#3a261d]"
            : "bg-gradient-to-br from-[#fffdf9] via-[#f7efe2] to-[#f0e0ca]"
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
