import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { LockinSymbol } from './LockinLogo';

export function LockinEmblem3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setFallback(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setFallback(true);
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 360;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 5.2);

    // Subtle studio lighting matching Deep Emerald + Muted Gold palette
    const ambient = new THREE.AmbientLight('#F5F0E5', 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#B69A55', 1.6);
    keyLight.position.set(3, 4, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#E9DFC9', 1.1);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    // Layered LOCKIN geometric structure
    const group = new THREE.Group();
    scene.add(group);

    // Core emerald faceted crystal (Present -> Future)
    const coreGeo = new THREE.OctahedronGeometry(1.05, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: '#123C32',
      roughness: 0.28,
      metalness: 0.35,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.scale.set(1, 1.25, 1);
    group.add(coreMesh);

    // Wireframe lattice in warm beige
    const wireGeo = new THREE.OctahedronGeometry(1.24, 0);
    const wireMat = new THREE.MeshBasicMaterial({
      color: '#E9DFC9',
      wireframe: true,
      transparent: true,
      opacity: 0.32,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    wireMesh.scale.set(1, 1.25, 1);
    group.add(wireMesh);

    // Muted gold trajectory ring
    const ringGeo = new THREE.TorusGeometry(1.65, 0.032, 12, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#B69A55',
      roughness: 0.25,
      metalness: 0.75,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.36;
    ringMesh.rotation.y = -Math.PI * 0.14;
    group.add(ringMesh);

    // Second subtle inner orbital ring
    const ring2Geo = new THREE.TorusGeometry(1.38, 0.018, 10, 48);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: '#E9DFC9',
      roughness: 0.4,
      metalness: 0.4,
      transparent: true,
      opacity: 0.65,
    });
    const ring2Mesh = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2Mesh.rotation.x = -Math.PI * 0.28;
    ring2Mesh.rotation.z = Math.PI * 0.22;
    group.add(ring2Mesh);

    // Mouse-responsive subtle target
    let targetX = 0;
    let targetY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      targetY = nx * 0.35;
      targetX = ny * 0.22;
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Pause when offscreen or tab hidden
    let isVisible = true;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    let rafId = 0;
    let t = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || document.hidden) return;
      t += 0.008;
      group.rotation.y += (targetY + Math.sin(t * 0.6) * 0.2 - group.rotation.y) * 0.04;
      group.rotation.x += (targetX + Math.cos(t * 0.5) * 0.08 - group.rotation.x) * 0.04;
      group.position.y = Math.sin(t) * 0.07;
      ringMesh.rotation.z += 0.0025;
      ring2Mesh.rotation.z -= 0.0018;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="p-8 rounded-3xl bg-[#123C32]/8 border border-[#123C32]/15 shadow-lg">
          <LockinSymbol size={120} theme="dark" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-[300px] sm:h-[360px] lg:h-[400px] cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D LOCKIN emblem"
    />
  );
}
