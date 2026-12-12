"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface InkAtmosphereCanvasProps {
  className?: string;
  variant?: "warm" | "dusk";
  intensity?: number;
}

const AURORA_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

/**
 * Velvet-smooth liquid silk mesh gradient shader (no harsh grain or muddy noise).
 */
const AURORA_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uIntensity;
  uniform vec3 uBase;
  uniform vec3 uGold;
  uniform vec3 uRose;
  uniform vec3 uIndigo;

  varying vec2 vUv;

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = vUv * aspect;
    vec2 m = uMouse * aspect;

    float t = uTime * 0.24;

    // Three softly orbiting luminous color anchors
    vec2 c1 = vec2(0.28 + 0.14 * sin(t * 0.9), 0.68 + 0.12 * cos(t * 0.7)) * aspect;
    vec2 c2 = vec2(0.74 + 0.15 * cos(t * 0.8), 0.56 + 0.16 * sin(t * 1.1)) * aspect;
    vec2 c3 = vec2(0.52 + 0.18 * sin(t * 0.6 + 1.8), 0.26 + 0.12 * cos(t * 0.9)) * aspect;

    // Gentle pointer pull toward cursor
    c1 = mix(c1, m, 0.14);
    c2 = mix(c2, m, 0.10);

    float d1 = exp(-dot(p - c1, p - c1) * 3.1);
    float d2 = exp(-dot(p - c2, p - c2) * 2.8);
    float d3 = exp(-dot(p - c3, p - c3) * 2.6);
    float dm = exp(-dot(p - m, p - m) * 5.2);

    vec3 col = uBase;
    col = mix(col, uGold, clamp(d1 * 0.52 * uIntensity, 0.0, 0.65));
    col = mix(col, uRose, clamp(d2 * 0.42 * uIntensity, 0.0, 0.55));
    col = mix(col, uIndigo, clamp(d3 * 0.36 * uIntensity, 0.0, 0.5));
    col = mix(col, mix(uGold, uRose, 0.45), clamp(dm * 0.26 * uIntensity, 0.0, 0.35));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const RIBBON_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uSeed;
  uniform float uSpread;

  varying float vProgress;
  varying float vCrest;

  void main() {
    vProgress = uv.x;
    vec3 pos = position;

    float x = pos.x;
    float t = uTime * 0.75;

    // Layered harmonic silk-wave motion in 3D space
    float wave1 = sin(x * 1.15 + t + uSeed * 1.7) * 0.26;
    float wave2 = cos(x * 0.68 - t * 0.8 + uSeed * 2.3) * 0.18;
    float wave3 = sin(x * 2.1 + t * 1.25 + uSeed) * 0.07;

    // Smooth cursor ripple along X
    float mouseWorldX = (uMouse.x - 0.5) * 6.4;
    float mouseWorldY = (uMouse.y - 0.5) * 2.4;
    float distToMouse = abs(x - mouseWorldX);
    float cursorPull = exp(-distToMouse * 0.85) * mouseWorldY * 0.42;

    pos.y += wave1 + wave2 + cursorPull + uSpread;
    pos.z += cos(x * 0.9 + t * 0.65 + uSeed) * 0.36 + wave3 * 2.0;

    vCrest = clamp((wave1 + wave2) * 1.4 + 0.5, 0.0, 1.0);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const RIBBON_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uColorStart;
  uniform vec3 uColorEnd;
  uniform float uOpacity;

  varying float vProgress;
  varying float vCrest;

  void main() {
    // Graceful taper fade at left and right edges
    float edgeFade = smoothstep(0.0, 0.16, vProgress) * smoothstep(1.0, 0.84, vProgress);
    vec3 color = mix(uColorStart, uColorEnd, clamp(vProgress * 0.7 + vCrest * 0.3, 0.0, 1.0));
    float alpha = edgeFade * uOpacity * (0.65 + 0.35 * vCrest);
    gl_FragColor = vec4(color, alpha);
  }
`;

const BOKEH_VERTEX_SHADER = /* glsl */ `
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
    pos.y += sin(uTime * 0.48 + aPhase) * 0.18;
    pos.x += cos(uTime * 0.34 + aPhase * 1.2) * 0.15;
    pos.x += (uMouse.x - 0.5) * 0.22 * (aScale * 0.5);
    pos.y += (uMouse.y - 0.5) * 0.16 * (aScale * 0.5);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aScale * (46.0 / max(-mvPos.z, 0.8));
    vAlpha = 0.22 + 0.18 * sin(uTime * 0.9 + aPhase);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BOKEH_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    // Soft luminous bokeh halo
    float glow = pow(1.0 - d * 2.0, 2.2);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

/**
 * 3-Layer Three.js + WebGL + GLSL Background:
 * 1. Liquid silk mesh gradient aurora
 * 2. 16 undulating 3D calligraphic ink-silk wave ribbons reacting to pointer
 * 3. Soft luminous jewel-tone bokeh orbs with subtle depth parallax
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
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 20);
    camera.position.set(0, 0.15, 3.6);

    const mouseTarget = new THREE.Vector2(0.5, 0.5);
    const mouseCurrent = new THREE.Vector2(0.5, 0.5);

    const isDusk = variant === "dusk";

    // Layer 1: Smooth Silk Aurora Backdrop
    const auroraUniforms = {
      uTime: { value: 0 },
      uMouse: { value: mouseCurrent },
      uResolution: { value: new THREE.Vector2(width, height) },
      uIntensity: { value: intensity },
      uBase: { value: new THREE.Color(isDusk ? "#181416" : "#FAF6EE") },
      uGold: { value: new THREE.Color(isDusk ? "#93461E" : "#FBE0B4") },
      uRose: { value: new THREE.Color(isDusk ? "#7C2048" : "#F7D3E1") },
      uIndigo: { value: new THREE.Color(isDusk ? "#223B6B" : "#D4E1F9") },
    };

    const auroraGeo = new THREE.PlaneGeometry(2, 2);
    const auroraMat = new THREE.ShaderMaterial({
      vertexShader: AURORA_VERTEX_SHADER,
      fragmentShader: AURORA_FRAGMENT_SHADER,
      uniforms: auroraUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    auroraMesh.renderOrder = -2;
    scene.add(auroraMesh);

    // Layer 2: 3D Undulating Calligraphic Silk-Wave Ribbons
    const ribbonGroup = new THREE.Group();
    ribbonGroup.rotation.x = -0.18;
    scene.add(ribbonGroup);

    const ribbonColors: [string, string][] = isDusk
      ? [
          ["#F5BA6E", "#E892AF"],
          ["#E892AF", "#89A8DF"],
          ["#B44C2E", "#F5BA6E"],
        ]
      : [
          ["#B44C2E", "#D97706"],
          ["#BE185D", "#D97706"],
          ["#2B4C7E", "#0F766E"],
          ["#D97706", "#BE185D"],
        ];

    const ribbonCount = 16;
    const ribbonSegments = 128;
    const ribbonDisposables: {
      geo: THREE.BufferGeometry;
      mat: THREE.ShaderMaterial;
    }[] = [];

    for (let i = 0; i < ribbonCount; i++) {
      const positions = new Float32Array(ribbonSegments * 3);
      const uvs = new Float32Array(ribbonSegments * 2);

      for (let s = 0; s < ribbonSegments; s++) {
        const u = s / (ribbonSegments - 1);
        positions[s * 3] = (u - 0.5) * 7.2;
        positions[s * 3 + 1] = 0;
        positions[s * 3 + 2] = -0.4 + (i / ribbonCount) * 0.9;
        uvs[s * 2] = u;
        uvs[s * 2 + 1] = 0.5;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

      const [cStart, cEnd] = ribbonColors[i % ribbonColors.length];
      const mat = new THREE.ShaderMaterial({
        vertexShader: RIBBON_VERTEX_SHADER,
        fragmentShader: RIBBON_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uMouse: { value: mouseCurrent },
          uSeed: { value: i * 0.42 },
          uSpread: { value: ((i - ribbonCount / 2) / ribbonCount) * 1.15 },
          uColorStart: { value: new THREE.Color(cStart) },
          uColorEnd: { value: new THREE.Color(cEnd) },
          uOpacity: { value: isDusk ? 0.42 : 0.34 },
        },
        transparent: true,
        depthWrite: false,
      });

      const line = new THREE.Line(geo, mat);
      ribbonGroup.add(line);
      ribbonDisposables.push({ geo, mat });
    }

    // Layer 3: Soft Luminous Jewel-Tone Bokeh Orbs
    const bokehPalette = [
      new THREE.Color("#D97706"),
      new THREE.Color("#BE185D"),
      new THREE.Color("#2B4C7E"),
      new THREE.Color("#B44C2E"),
      new THREE.Color("#0F766E"),
    ];
    const bokehCount = 22;
    const bPos = new Float32Array(bokehCount * 3);
    const bScale = new Float32Array(bokehCount);
    const bPhase = new Float32Array(bokehCount);
    const bColor = new Float32Array(bokehCount * 3);

    for (let i = 0; i < bokehCount; i++) {
      bPos[i * 3] = (Math.random() - 0.5) * 5.2;
      bPos[i * 3 + 1] = (Math.random() - 0.5) * 2.6;
      bPos[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
      bScale[i] = 1.4 + Math.random() * 2.8;
      bPhase[i] = Math.random() * Math.PI * 2;
      const c = bokehPalette[i % bokehPalette.length];
      bColor[i * 3] = c.r;
      bColor[i * 3 + 1] = c.g;
      bColor[i * 3 + 2] = c.b;
    }

    const bokehGeo = new THREE.BufferGeometry();
    bokehGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
    bokehGeo.setAttribute("aScale", new THREE.BufferAttribute(bScale, 1));
    bokehGeo.setAttribute("aPhase", new THREE.BufferAttribute(bPhase, 1));
    bokehGeo.setAttribute("aColor", new THREE.BufferAttribute(bColor, 3));

    const bokehMat = new THREE.ShaderMaterial({
      vertexShader: BOKEH_VERTEX_SHADER,
      fragmentShader: BOKEH_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: mouseCurrent },
      },
      transparent: true,
      depthWrite: false,
    });

    const bokehPoints = new THREE.Points(bokehGeo, bokehMat);
    scene.add(bokehPoints);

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
        auroraUniforms.uResolution.value.set(w, h);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();

    const renderLoop = () => {
      const elapsed = clock.getElapsedTime();
      mouseCurrent.lerp(mouseTarget, 0.055);

      auroraUniforms.uTime.value = elapsed;
      bokehMat.uniforms.uTime.value = elapsed;
      for (const item of ribbonDisposables) {
        item.mat.uniforms.uTime.value = elapsed;
      }

      // Subtle cinematic camera parallax following cursor
      camera.position.x = (mouseCurrent.x - 0.5) * 0.24;
      camera.position.y = 0.15 + (mouseCurrent.y - 0.5) * 0.14;
      camera.lookAt(0, 0, 0);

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
      auroraGeo.dispose();
      auroraMat.dispose();
      bokehGeo.dispose();
      bokehMat.dispose();
      for (const item of ribbonDisposables) {
        item.geo.dispose();
        item.mat.dispose();
      }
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
            ? "bg-gradient-to-br from-[#181416] via-[#341f27] to-[#202d47]"
            : "bg-gradient-to-br from-[#FAF6EE] via-[#FBE0B4] to-[#F7D3E1]"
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
