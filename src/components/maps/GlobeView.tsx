"use client";
/**
 * TELLURIVIA 3D Earth engine (Directive §12, §20, §33).
 * three.js + three-globe (single rendering stack; ADR-0003). Analytical encodings first:
 * country caps are coloured by the active indicator; no photographic texture competes with data.
 *
 * Performance: device-pixel-ratio cap, on-demand rendering (frames only while interacting,
 * tweening, auto-rotating or animating arcs), paused when the tab is hidden or the canvas is
 * off-screen, full GPU resource disposal on unmount, WebGL context-loss → onFailure (2D fallback).
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import ThreeGlobe from "three-globe";
import { geoContains } from "d3-geo";
import type { CountryFeature } from "./ChoroplethMap";

export interface GlobeArc {
  id: string;
  from: [number, number];
  to: [number, number];
  color: string;
}

export interface GlobeFocus {
  lng: number;
  lat: number;
  altitude: number; // in globe radii above surface
}

interface Props {
  features: CountryFeature[];
  fill: (entityId: string | null) => string;
  selected: string | null;
  highlight: Set<string> | null;
  arcs: GlobeArc[];
  focus: GlobeFocus | null;
  reducedMotion: boolean;
  autoRotate?: boolean;
  onSelect: (entityId: string) => void;
  onHover: (entityId: string | null, name: string | null) => void;
  onFailure: (reason: string) => void;
  ariaLabel: string;
  /** Lower geometry/atmosphere detail on constrained devices. */
  lowPower?: boolean;
}

const R = 100; // three-globe radius

export default function GlobeView(props: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const api = useRef<{
    globe: ThreeGlobe;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    requestRender: () => void;
    flyTo: (f: GlobeFocus) => void;
    setAutoRotate: (on: boolean) => void;
  } | null>(null);
  const propsRef = useRef(props);
  useLayoutEffect(() => {
    propsRef.current = props;
  });

  // ── Mount once ──
  useEffect(() => {
    const mount = mountRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !propsRef.current.lowPower, alpha: true, powerPreference: "high-performance" });
    } catch {
      propsRef.current.onFailure("WebGL could not be initialised on this device.");
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, propsRef.current.lowPower ? 1.25 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.touchAction = "none";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 1, 4000);
    camera.position.set(0, 120, 330);

    scene.add(new THREE.AmbientLight(0xbcd0ea, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(-200, 260, 300);
    camera.add(key);
    scene.add(camera);

    const globeMat = new THREE.MeshPhongMaterial({ color: 0x08111c, emissive: 0x03070c, shininess: 6, specular: 0x1a2a3d });
    const globe = new ThreeGlobe({ animateIn: false })
      .globeMaterial(globeMat)
      .showGraticules(true)
      .showAtmosphere(true)
      .atmosphereColor("#4F9DFF")
      .atmosphereAltitude(0.16)
      .polygonGeoJsonGeometry("geometry")
      .polygonCapCurvatureResolution(propsRef.current.lowPower ? 8 : 4)
      .polygonsTransitionDuration(0)
      .arcDashLength(0.45)
      .arcDashGap(0.25)
      .arcStroke(0.45)
      .arcAltitudeAutoScale(0.35);
    scene.add(globe);

    // Restrained star field (deterministic, sparse, static).
    const starGeo = new THREE.BufferGeometry();
    const N = propsRef.current.lowPower ? 400 : 1100;
    const pos = new Float32Array(N * 3);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      const u = rnd() * 2 - 1;
      const t = rnd() * Math.PI * 2;
      const d = 1400 + rnd() * 900;
      const s = Math.sqrt(1 - u * u);
      pos.set([d * s * Math.cos(t), d * u, d * s * Math.sin(t)], i * 3);
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0x8290a3, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.55 });
    scene.add(new THREE.Points(starGeo, starMat));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = R * 1.25;
    controls.maxDistance = R * 5;
    controls.rotateSpeed = 0.5;
    controls.zoomSpeed = 0.8;
    controls.autoRotateSpeed = 0.35;

    // ── On-demand render loop ──
    let raf = 0;
    let visible = true;
    let tween: { from: THREE.Vector3; to: THREE.Vector3; t0: number; dur: number } | null = null;
    const needsContinuous = () => (controls.autoRotate && !propsRef.current.reducedMotion) || (!propsRef.current.reducedMotion && propsRef.current.arcs.length > 0);
    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      let active = false;
      if (tween) {
        const k = Math.min(1, (now - tween.t0) / tween.dur);
        const e = 1 - Math.pow(1 - k, 3);
        // spherical interpolation keeps the camera outside the globe
        const a = tween.from.clone().normalize();
        const b = tween.to.clone().normalize();
        const dir = a.lerp(b, e).normalize();
        const len = tween.from.length() + (tween.to.length() - tween.from.length()) * e;
        camera.position.copy(dir.multiplyScalar(len));
        camera.lookAt(0, 0, 0);
        if (k >= 1) tween = null;
        active = true;
      }
      const changed = controls.update();
      globe.setPointOfView(camera);
      renderer.render(scene, camera);
      if (active || changed || needsContinuous()) raf = requestAnimationFrame(frame);
    };
    const requestRender = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };
    controls.addEventListener("change", requestRender);
    controls.addEventListener("start", requestRender);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      globe.rendererSize(new THREE.Vector2(w * dpr, h * dpr));
      requestRender();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && document.visibilityState === "visible";
      if (visible) requestRender();
    });
    io.observe(mount);
    const onVis = () => {
      visible = document.visibilityState === "visible";
      if (visible) requestRender();
    };
    document.addEventListener("visibilitychange", onVis);

    // ── Context loss → graceful 2D fallback ──
    const onLost = (e: Event) => {
      e.preventDefault();
      propsRef.current.onFailure("The 3D renderer lost its graphics context.");
    };
    renderer.domElement.addEventListener("webglcontextlost", onLost);

    // ── Picking ──
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const globeSphere = new THREE.Sphere(new THREE.Vector3(), R);
    const pick = (clientX: number, clientY: number): { id: string | null; name: string | null } => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (!raycaster.ray.intersectSphere(globeSphere, hit)) return { id: null, name: null };
      const { lat, lng } = globe.toGeoCoords(hit);
      const f = propsRef.current.features.find((ft) => geoContains(ft, [lng, lat]));
      return { id: f?.properties.entity ?? null, name: f?.properties.name ?? null };
    };
    let down: { x: number; y: number } | null = null;
    let lastHover: string | null = null;
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
      controls.autoRotate = false;
    };
    const onUp = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) {
        const { id } = pick(e.clientX, e.clientY);
        if (id) propsRef.current.onSelect(id);
      }
      down = null;
    };
    let hoverPending = false;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || down || hoverPending) return;
      hoverPending = true;
      requestAnimationFrame(() => {
        hoverPending = false;
        const { id, name } = pick(e.clientX, e.clientY);
        if (id !== lastHover) {
          lastHover = id;
          propsRef.current.onHover(id, name);
          renderer.domElement.style.cursor = id ? "pointer" : "grab";
        }
      });
    };
    const onLeave = () => {
      lastHover = null;
      propsRef.current.onHover(null, null);
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerleave", onLeave);

    const flyTo = (f: GlobeFocus) => {
      const c = globe.getCoords(f.lat, f.lng, f.altitude);
      const to = new THREE.Vector3(c.x, c.y, c.z);
      if (propsRef.current.reducedMotion) {
        camera.position.copy(to);
        camera.lookAt(0, 0, 0);
        tween = null;
      } else tween = { from: camera.position.clone(), to, t0: performance.now(), dur: 1100 };
      controls.autoRotate = false;
      requestRender();
    };

    api.current = {
      globe,
      camera,
      controls,
      requestRender,
      flyTo,
      setAutoRotate: (on) => {
        controls.autoRotate = on && !propsRef.current.reducedMotion;
        requestRender();
      },
    };

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      controls.dispose();
      globe.pauseAnimation?.();
      (globe as unknown as { _destructor?: () => void })._destructor?.();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      api.current = null;
    };
  }, []);

  // ── Data-driven updates ──
  const { features, fill, selected, highlight, arcs, focus, autoRotate, reducedMotion } = props;
  useEffect(() => {
    const a = api.current;
    if (!a) return;
    a.globe
      .polygonsData(features)
      .polygonCapColor((d: object) => {
        const f = d as CountryFeature;
        const id = f.properties.entity;
        const dim = highlight && (!id || !highlight.has(id));
        const c = new THREE.Color(fill(id));
        if (dim) c.lerp(new THREE.Color(0x08111c), 0.72);
        return `#${c.getHexString()}`;
      })
      .polygonSideColor(() => "rgba(10,18,28,0.85)")
      .polygonStrokeColor((d: object) => ((d as CountryFeature).properties.entity === selected ? "#E8EDF5" : "rgba(7,11,18,0.9)"))
      .polygonAltitude((d: object) => ((d as CountryFeature).properties.entity === selected ? 0.03 : 0.006));
    a.requestRender();
  }, [features, fill, selected, highlight]);

  useEffect(() => {
    const a = api.current;
    if (!a) return;
    a.globe
      .arcsData(arcs)
      .arcStartLat((d: object) => (d as GlobeArc).from[1])
      .arcStartLng((d: object) => (d as GlobeArc).from[0])
      .arcEndLat((d: object) => (d as GlobeArc).to[1])
      .arcEndLng((d: object) => (d as GlobeArc).to[0])
      .arcColor((d: object) => (d as GlobeArc).color)
      .arcDashAnimateTime(reducedMotion ? 0 : 2400);
    a.requestRender();
  }, [arcs, reducedMotion]);

  useEffect(() => {
    if (focus) api.current?.flyTo(focus);
  }, [focus]);

  useEffect(() => {
    api.current?.setAutoRotate(!!autoRotate);
  }, [autoRotate, reducedMotion]);

  return <div ref={mountRef} className="absolute inset-0" role="img" aria-label={props.ariaLabel} />;
}
