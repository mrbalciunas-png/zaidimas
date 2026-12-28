"use client";

import { useEffect, useRef, useState } from "react";

export default function VRShooter() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState("Paspausk „Enter VR“ ir pradėk žaidimą.");
  const [vrReady, setVrReady] = useState(false);

  useEffect(() => {
    let renderer: any;
    let animationStarted = false;
    let cleanup = () => {};

    const start = async () => {
      const THREE = await import("three");
      const { VRButton } = await import("three/addons/webxr/VRButton.js");
      const host = hostRef.current;
      if (!host) return;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x071426);
      scene.fog = new THREE.Fog(0x071426, 14, 42);

      const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100);
      camera.position.set(0, 1.65, 5);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.xr.enabled = true;
      renderer.xr.setReferenceSpaceType("local-floor");
      host.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xb9dcff, 0x18233a, 2.1));
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
      keyLight.position.set(-4, 8, 5);
      scene.add(keyLight);

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(80, 80),
        new THREE.MeshStandardMaterial({ color: 0x15243a, roughness: 0.92 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.03;
      scene.add(floor);

      const grid = new THREE.GridHelper(80, 80, 0x31516f, 0x20364d);
      grid.position.y = 0.005;
      scene.add(grid);

      const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x142d49, roughness: 0.8 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 8, 0.5), wallMaterial);
      backWall.position.set(0, 4, -15);
      scene.add(backWall);

      const targets: any[] = [];
      const targetGeometry = new THREE.IcosahedronGeometry(0.42, 1);
      const targetMaterial = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x087b9a,
        emissiveIntensity: 1.6,
        metalness: 0.25,
        roughness: 0.3,
      });

      const spawnTarget = (target: any) => {
        target.position.set((Math.random() - 0.5) * 11, 1.1 + Math.random() * 3.2, -7 - Math.random() * 7);
        target.visible = true;
        target.userData.active = true;
      };

      for (let i = 0; i < 7; i++) {
        const target = new THREE.Mesh(targetGeometry, targetMaterial.clone());
        target.userData.phase = Math.random() * Math.PI * 2;
        scene.add(target);
        targets.push(target);
        spawnTarget(target);
      }

      const controllers: any[] = [];
      const raycaster = new THREE.Raycaster();
      const tempMatrix = new THREE.Matrix4();

      const makeBlaster = (controller: any) => {
        const grip = new THREE.Mesh(
          new THREE.BoxGeometry(0.075, 0.13, 0.22),
          new THREE.MeshStandardMaterial({ color: 0x26374d, metalness: 0.7, roughness: 0.3 })
        );
        grip.position.set(0, -0.035, -0.08);
        controller.add(grip);
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.045, 0.32, 12),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x087b9a, emissiveIntensity: 1.2, metalness: 0.6 })
        );
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.015, -0.27);
        controller.add(barrel);
        const glow = new THREE.PointLight(0x22d3ee, 0.8, 1.5);
        glow.position.set(0, 0.02, -0.42);
        controller.add(glow);
      };

      const shootFrom = (origin: any, direction: any) => {
        raycaster.set(origin, direction);
        const hits = raycaster.intersectObjects(targets.filter((t) => t.userData.active), false);
        if (!hits.length) return;
        const hit = hits[0].object;
        hit.userData.active = false;
        hit.visible = false;
        setScore((value) => value + 10);
        setStatus("Puikus pataikymas! +10 taškų");
        window.setTimeout(() => {
          if (hit.parent) spawnTarget(hit);
        }, 650);
      };

      for (let i = 0; i < 2; i++) {
        const controller = renderer.xr.getController(i);
        controller.addEventListener("select", () => {
          tempMatrix.identity().extractRotation(controller.matrixWorld);
          const direction = new THREE.Vector3(0, 0, -1).applyMatrix4(tempMatrix);
          const origin = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
          shootFrom(origin, direction);
        });
        makeBlaster(controller);
        scene.add(controller);
        controllers.push(controller);
      }

      const onClick = () => {
        const direction = new THREE.Vector3();
        camera.getWorldDirection(direction);
        shootFrom(camera.position.clone(), direction);
      };
      renderer.domElement.addEventListener("click", onClick);

      const onResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener("resize", onResize);

      const vrButton = VRButton.createButton(renderer);
      vrButton.style.position = "fixed";
      vrButton.style.left = "50%";
      vrButton.style.bottom = "26px";
      vrButton.style.transform = "translateX(-50%)";
      vrButton.style.padding = "14px 24px";
      vrButton.style.border = "1px solid rgba(103,232,249,.7)";
      vrButton.style.borderRadius = "999px";
      vrButton.style.background = "#0891b2";
      vrButton.style.color = "white";
      vrButton.style.font = "600 15px system-ui";
      vrButton.style.letterSpacing = ".02em";
      vrButton.style.cursor = "pointer";
      host.appendChild(vrButton);
      setVrReady(true);

      renderer.xr.addEventListener("sessionstart", () => setStatus("VR režimas įjungtas. Taikyk valdikliu ir spausk gaiduką!"));
      renderer.xr.addEventListener("sessionend", () => setStatus("VR režimas išjungtas. Gali vėl paspausti „Enter VR“."));

      renderer.setAnimationLoop((time: number) => {
        targets.forEach((target) => {
          if (target.userData.active) {
            target.rotation.y += 0.012;
            target.rotation.x += 0.006;
            target.position.y += Math.sin(time * 0.0015 + target.userData.phase) * 0.0018;
          }
        });
        renderer.render(scene, camera);
      });
      animationStarted = true;

      cleanup = () => {
        window.removeEventListener("resize", onResize);
        renderer.domElement.removeEventListener("click", onClick);
        renderer.setAnimationLoop(null);
        if (renderer.xr.isPresenting) renderer.xr.getSession()?.end();
        renderer.dispose();
        renderer.domElement.remove();
        vrButton.remove();
        scene.traverse((object: any) => {
          object.geometry?.dispose?.();
          if (Array.isArray(object.material)) object.material.forEach((m: any) => m.dispose?.());
          else object.material?.dispose?.();
        });
      };
    };

    start().catch((error) => {
      console.error(error);
      setStatus("Nepavyko paleisti 3D scenos. Atidaryk svetainę naujausioje Meta Quest Browser versijoje.");
    });

    return () => {
      if (animationStarted) cleanup();
    };
  }, []);

  return (
    <main className="fixed inset-0 z-[100] overflow-hidden bg-slate-950 text-white">
      <div ref={hostRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute left-4 top-4 right-4 flex items-start justify-between gap-3">
        <div className="rounded-2xl border border-cyan-300/20 bg-slate-950/75 px-4 py-3 shadow-xl backdrop-blur">
          <div className="text-xs font-semibold uppercase tracking-[.22em] text-cyan-300">QUEST 3 · VR ARCADE</div>
          <h1 className="mt-1 text-xl font-black sm:text-2xl">NEON RANGE</h1>
          <p className="mt-1 max-w-xs text-xs text-slate-300">Taikyk į šviečiančius taikinius ir rink taškus.</p>
        </div>
        <div className="rounded-2xl border border-cyan-300/20 bg-slate-950/75 px-4 py-3 text-right shadow-xl backdrop-blur">
          <div className="text-xs uppercase tracking-widest text-slate-400">Taškai</div>
          <div className="text-3xl font-black tabular-nums text-cyan-300">{score}</div>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-24 left-1/2 w-[min(92vw,480px)] -translate-x-1/2 rounded-xl border border-white/10 bg-slate-950/75 px-4 py-3 text-center text-sm text-slate-200 backdrop-blur">
        {status}
        <div className="mt-1 text-xs text-slate-400">Quest 3: nukreipk valdiklį į taikinį ir spausk gaiduką.</div>
      </div>
      {!vrReady && <div className="pointer-events-none absolute bottom-5 left-0 right-0 text-center text-xs text-slate-400">Kraunama VR scena…</div>}
    </main>
  );
}
