"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface InkAtmosphereCanvasProps {
  className?: string;
  variant?: "warm" | "dusk";
  intensity?: number;
}

const LIQUID_AURORA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

/**
 * Curious, pearlescent ink-ripple & shifting iridescent aurora backdrop.
 */
const LIQUID_AURORA_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uVelocity;
  uniform vec2 uResolution;
  uniform float uIntensity;
  uniform vec3 uBase;
  uniform vec3 uCrimson;
  uniform vec3 uGold;
  uniform vec3 uIndigo;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = vUv * aspect;
    vec2 m = uMouse * aspect;

    float t = uTime * 0.28;

    // Curious flowing wave interference
    float w1 = sin(p.x * 2.4 + t + noise(p * 1.8 + t * 0.3) * 1.8);
    float w2 = cos(p.y * 2.8 - t * 0.85 + noise(p * 2.1 - t * 0.25) * 1.6);
    float waveField = (w1 + w2) * 0.25 + 0.5;

    // Interactive concentric ripple around cursor
    float distM = length(p - m);
    float speed = clamp(length(uVelocity) * 16.0, 0.25, 1.4);
    float ripple = sin(distM * 18.0 - uTime * 3.8) * exp(-distM * 3.1) * 0.28 * speed;
    float aura = exp(-distM * distM * 2.8);

    vec3 col = uBase;
    col = mix(col, uGold, smoothstep(0.25, 0.85, waveField) * 0.34 * uIntensity);
    col = mix(col, uCrimson, smoothstep(0.48, 0.92, waveField + ripple) * 0.24 * uIntensity);
    col = mix(col, uIndigo, smoothstep(0.18, 0.72, 1.0 - waveField + ripple * 0.6) * 0.22 * uIntensity);

    // Warm pearlescent cursor bloom
    vec3 cursorTint = mix(uGold, uCrimson, 0.45 + 0.35 * sin(uTime));
    col = mix(col, cursorTint, clamp(aura * 0.36 * uIntensity + abs(ripple) * 0.45, 0.0, 0.55));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const SCULPTURE_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Gentle organic breathing along normal
    pos += normal * (sin(uTime * 1.4 + position.x * 2.2 + position.y * 2.0) * 0.032);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

/**
 * Iridescent glass-ribbon Fresnel shader for the floating 3D TorusKnot sculpture.
 */
const SCULPTURE_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.1);
    float shift = 0.5 + 0.5 * sin(vUv.x * 6.2831 + uTime * 0.7);
    vec3 irid = mix(uColorA, uColorB, shift);
    irid = mix(irid, uColorC, 0.35 + 0.35 * cos(vUv.y * 6.2831 - uTime * 0.5));
    float alpha = clamp(0.08 + fresnel * 0.56, 0.08, 0.62);
    gl_FragColor = vec4(irid, alpha);
  }
`;

const SPARKS_VERTEX = /* glsl */ `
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

    // Swirl orbital motion
    float angle = uTime * 0.18 + aPhase * 0.3;
    float s = sin(angle * 0.25);
    float c = cos(angle * 0.25);
    pos.xy = mat2(c, -s, s, c) * pos.xy;

    pos.y += sin(uTime * 0.7 + aPhase) * 0.16;
    pos.x += cos(uTime * 0.55 + aPhase * 1.4) * 0.14;

    // Curious magnetic attraction/swirl around cursor
    vec2 mouseWorld = vec2((uMouse.x - 0.5) * 4.5, (uMouse.y - 0.5) * 2.6);
    vec2 diff = mouseWorld - pos.xy;
    float dist = length(diff);
    float pull = exp(-dist * 1.2) * 0.35;
    pos.xy += diff * pull;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aScale * (34.0 / max(-mvPos.z, 0.7));
    vAlpha = 0.32 + 0.38 * sin(uTime * 1.3 + aPhase);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SPARKS_FRAGMENT = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float core = pow(1.0 - d * 2.0, 1.9);
    gl_FragColor = vec4(vColor, core * clamp(vAlpha, 0.12, 0.78));
  }
`;

/**
 * Exciting 3-Layer Three.js + WebGL + GLSL Atmosphere:
 * 1. Interactive pearlescent ink-ripple & wave aurora
 * 2. Floating 3D Fresnel iridescent glass sculpture (TorusKnot) reacting to cursor
 * 3. Magnetic swirling jewel-tone luminous sparks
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
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 20);
    camera.position.set(0, 0, 3.8);

    const mouseTarget = new THREE.Vector2(0.5, 0.5);
    const mouseCurrent = new THREE.Vector2(0.5, 0.5);
    const mousePrev = new THREE.Vector2(0.5, 0.5);
    const velocity = new THREE.Vector2(0, 0);

    const isDusk = variant === "dusk";

    // Layer 1: Pearlescent Liquid Ripple Backdrop
    const auroraUniforms = {
      uTime: { value: 0 },
      uMouse: { value: mouseCurrent },
      uVelocity: { value: velocity },
      uResolution: { value: new THREE.Vector2(width, height) },
      uIntensity: { value: intensity },
      uBase: { value: new THREE.Color(isDusk ? "#14151B" : "#F7F4EE") },
      uCrimson: { value: new THREE.Color(isDusk ? "#9F2B47" : "#E89B87") },
      uGold: { value: new THREE.Color(isDusk ? "#9A6B2F" : "#F8DEB2") },
      uIndigo: { value: new THREE.Color(isDusk ? "#253D6E" : "#C9D8F2") },
    };

    const auroraGeo = new THREE.PlaneGeometry(2, 2);
    const auroraMat = new THREE.ShaderMaterial({
      vertexShader: LIQUID_AURORA_VERTEX,
      fragmentShader: LIQUID_AURORA_FRAGMENT,
      uniforms: auroraUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    auroraMesh.renderOrder = -2;
    scene.add(auroraMesh);

    // Layer 2: Floating 3D Iridescent Fresnel Sculpture
    const knotGeo = new THREE.TorusKnotGeometry(0.95, 0.24, 140, 28, 2, 3);
    const knotMat = new THREE.ShaderMaterial({
      vertexShader: SCULPTURE_VERTEX,
      fragmentShader: SCULPTURE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color("#B83B24") },
        uColorB: { value: new THREE.Color("#D99B43") },
        uColorC: { value: new THREE.Color("#2B4C7E") },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sculpture = new THREE.Mesh(knotGeo, knotMat);
    sculpture.position.set(1.15, 0.05, -0.4);
    sculpture.scale.setScalar(0.95);
    scene.add(sculpture);

    // Secondary delicate wireframe ring orbiting gently
    const haloGeo = new THREE.TorusGeometry(1.45, 0.012, 16, 100);
    const haloMat = new THREE.MeshBasicMaterial({
      color: isDusk ? "#E6BE8A" : "#9A6B2F",
      transparent: true,
      opacity: isDusk ? 0.24 : 0.22,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(-1.1, 0.15, -0.6);
    halo.rotation.set(0.6, 0.4, 0);
    scene.add(halo);

    // Layer 3: Curious Magnetic Swirling Sparks
    const palette = [
      new THREE.Color("#B83B24"),
      new THREE.Color("#D98A36"),
      new THREE.Color("#2B4C7E"),
      new THREE.Color("#9F2B47"),
    ];
    const sparkCount = 46;
    const sPos = new Float32Array(sparkCount * 3);
    const sScale = new Float32Array(sparkCount);
    const sPhase = new Float32Array(sparkCount);
    const sColor = new Float32Array(sparkCount * 3);

    for (let i = 0; i < sparkCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 5.2;
      sPos[i * 3 + 1] = (Math.random() - 0.5) * 2.8;
      sPos[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
      sScale[i] = 0.9 + Math.random() * 1.8;
      sPhase[i] = Math.random() * Math.PI * 2;
      const c = palette[i % palette.length];
      sColor[i * 3] = c.r;
      sColor[i * 3 + 1] = c.g;
      sColor[i * 3 + 2] = c.b;
    }

    const sparksGeo = new THREE.BufferGeometry();
    sparksGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    sparksGeo.setAttribute("aScale", new THREE.BufferAttribute(sScale, 1));
    sparksGeo.setAttribute("aPhase", new THREE.BufferAttribute(sPhase, 1));
    sparksGeo.setAttribute("aColor", new THREE.BufferAttribute(sColor, 3));

    const sparksMat = new THREE.ShaderMaterial({
      vertexShader: SPARKS_VERTEX,
      fragmentShader: SPARKS_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: mouseCurrent },
      },
      transparent: true,
      depthWrite: false,
    });

    const sparks = new THREE.Points(sparksGeo, sparksMat);
    scene.add(sparks);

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
      mousePrev.copy(mouseCurrent);
      mouseCurrent.lerp(mouseTarget, 0.065);
      velocity.subVectors(mouseCurrent, mousePrev);

      auroraUniforms.uTime.value = elapsed;
      knotMat.uniforms.uTime.value = elapsed;
      sparksMat.uniforms.uTime.value = elapsed;

      // Sculptural 3D rotation + cursor tilt
      sculpture.rotation.x = elapsed * 0.14 + (mouseCurrent.y - 0.5) * 0.55;
      sculpture.rotation.y = elapsed * 0.22 + (mouseCurrent.x - 0.5) * 0.65;
      halo.rotation.z = elapsed * 0.1;
      halo.rotation.x = 0.6 + (mouseCurrent.y - 0.5) * 0.4;

      camera.position.x = (mouseCurrent.x - 0.5) * 0.28;
      camera.position.y = (mouseCurrent.y - 0.5) * 0.18;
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
      knotGeo.dispose();
      knotMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      sparksGeo.dispose();
      sparksMat.dispose();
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
            ? "bg-gradient-to-br from-[#14151B] via-[#261D29] to-[#1A253D]"
            : "bg-gradient-to-br from-[#F7F4EE] via-[#F8DEB2] to-[#E89B87]"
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
