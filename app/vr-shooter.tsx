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
      const host = hostRef.current;
      if (!host) return;

      const scene = new THREE.Scene();
      const skyColor = 0x9bc9e8;
      scene.background = new THREE.Color(skyColor);
      scene.fog = new THREE.Fog(skyColor, 32, 92);

      const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 120);
      camera.position.set(0, 1.65, 5);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.xr.enabled = true;
      renderer.xr.setReferenceSpaceType("local-floor");
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      host.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xdaf0ff, 0x526b37, 1.8));
      const keyLight = new THREE.DirectionalLight(0xfff1d2, 2.5);
      keyLight.position.set(-18, 28, 12);
      scene.add(keyLight);

      // Soft, uneven meadow ground instead of the old neon shooting-range floor.
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(110, 110, 1, 1),
        new THREE.MeshStandardMaterial({ color: 0x557d38, roughness: 1 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.055;
      scene.add(ground);

      // Thousands of lightweight instanced blades make knee-high meadow grass.
      const bladeGeometry = new THREE.BufferGeometry();
      bladeGeometry.setAttribute("position", new THREE.Float32BufferAttribute([
        0, 0, 0,
        0.035, 0.52, 0,
        0.008, 1, 0.035,
        -0.035, 0.52, 0,
      ], 3));
      bladeGeometry.setIndex([0, 1, 2, 0, 2, 3]);
      bladeGeometry.computeVertexNormals();
      const grassMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1,
        side: THREE.DoubleSide,
      });
      const grassCount = 6800;
      const grass = new THREE.InstancedMesh(bladeGeometry, grassMaterial, grassCount);
      const grassDummy = new THREE.Object3D();
      const grassColor = new THREE.Color();
      let grassPlaced = 0;
      for (let i = 0; i < grassCount * 1.5 && grassPlaced < grassCount; i++) {
        const x = (Math.random() - 0.5) * 76;
        const z = (Math.random() - 0.5) * 70 - 2;
        // Keep a clear walking lane and a clean line of sight to the targets.
        if (Math.abs(x) < 3.1 && z > -19 && z < 9) continue;
        if (Math.abs(x) < 6.2 && z > -17 && z < -5) continue;
        const height = 0.34 + Math.random() * 0.23;
        grassDummy.position.set(x, -0.045, z);
        grassDummy.rotation.set(0, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.18);
        grassDummy.scale.set(0.75 + Math.random() * 0.65, height, 0.75 + Math.random() * 0.65);
        grassDummy.updateMatrix();
        grass.setMatrixAt(grassPlaced, grassDummy.matrix);
        const shade = 0.78 + Math.random() * 0.42;
        grassColor.setRGB(0.42 * shade, 0.72 * shade, 0.25 * shade);
        grass.setColorAt(grassPlaced, grassColor);
        grassPlaced++;
      }
      grass.count = grassPlaced;
      grass.instanceMatrix.needsUpdate = true;
      if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
      scene.add(grass);

      // Low rolling hills soften the horizon and make the field feel open.
      const hillGeometry = new THREE.SphereGeometry(1, 16, 12);
      const hillMaterial = new THREE.MeshStandardMaterial({ color: 0x789b55, roughness: 1 });
      [
        [-34, -1.7, -34, 24, 5, 13],
        [32, -1.9, -38, 27, 5.5, 15],
        [-39, -1.8, 8, 20, 4.5, 18],
        [40, -1.8, 12, 22, 4.5, 17],
      ].forEach(([x, y, z, sx, sy, sz]) => {
        const hill = new THREE.Mesh(hillGeometry, hillMaterial);
        hill.position.set(x, y, z);
        hill.scale.set(sx, sy, sz);
        scene.add(hill);
      });

      // A loose ring of trees frames the meadow without blocking the play area.
      const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.25, 2.5, 7);
      const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x705038, roughness: 1 });
      const crownGeometry = new THREE.ConeGeometry(1.65, 3.8, 8);
      const crownMaterial = new THREE.MeshStandardMaterial({ color: 0x376b3b, roughness: 1 });
      const crownMaterial2 = new THREE.MeshStandardMaterial({ color: 0x4c8044, roughness: 1 });
      const treeSpots = [
        [-24, -23], [-16, -29], [-5, -34], [9, -32], [22, -28], [31, -19],
        [-31, -5], [-34, 13], [-23, 25], [-11, 30], [5, 32], [19, 27],
        [31, 18], [35, 2], [25, 8], [-27, 9],
      ];
      treeSpots.forEach(([x, z], index) => {
        const scale = 0.8 + Math.random() * 0.55;
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.set(x, 1.05 * scale, z);
        trunk.scale.setScalar(scale);
        scene.add(trunk);
        const crown = new THREE.Mesh(crownGeometry, index % 2 ? crownMaterial : crownMaterial2);
        crown.position.set(x, 3.1 * scale, z);
        crown.scale.set(scale, scale, scale);
        scene.add(crown);
      });

      // Small wildflowers add natural color without expensive particle effects.
      const flowerGeometry = new THREE.SphereGeometry(0.045, 6, 5);
      const flowerMaterial = new THREE.MeshBasicMaterial({ color: 0xffe6a1 });
      const flowers = new THREE.InstancedMesh(flowerGeometry, flowerMaterial, 150);
      const flowerDummy = new THREE.Object3D();
      let flowerPlaced = 0;
      for (let i = 0; i < 150; i++) {
        const x = (Math.random() - 0.5) * 58;
        const z = (Math.random() - 0.5) * 48 - 3;
        if (Math.abs(x) < 3.5 && z > -18 && z < 8) continue;
        flowerDummy.position.set(x, 0.12 + Math.random() * 0.12, z);
        flowerDummy.scale.setScalar(0.65 + Math.random() * 0.8);
        flowerDummy.updateMatrix();
        flowers.setMatrixAt(flowerPlaced++, flowerDummy.matrix);
      }
      flowers.count = flowerPlaced;
      flowers.instanceMatrix.needsUpdate = true;
      scene.add(flowers);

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

        // Linksmas veidukas ant kiekvieno taikinio priekinės pusės.
        const faceMaterial = new THREE.MeshBasicMaterial({ color: 0x071426 });
        const eyeGeometry = new THREE.SphereGeometry(0.045, 12, 10);
        const leftEye = new THREE.Mesh(eyeGeometry, faceMaterial);
        leftEye.position.set(-0.13, 0.10, 0.365);
        const rightEye = new THREE.Mesh(eyeGeometry, faceMaterial);
        rightEye.position.set(0.13, 0.10, 0.365);
        target.add(leftEye, rightEye);

        const smilePoints = [
          new THREE.Vector3(-0.16, -0.07, 0.355),
          new THREE.Vector3(-0.09, -0.15, 0.39),
          new THREE.Vector3(0, -0.17, 0.405),
          new THREE.Vector3(0.09, -0.15, 0.39),
          new THREE.Vector3(0.16, -0.07, 0.355),
        ];
        const smileCurve = new THREE.CatmullRomCurve3(smilePoints);
        const smile = new THREE.Mesh(
          new THREE.TubeGeometry(smileCurve, 18, 0.022, 8, false),
          faceMaterial
        );
        target.add(smile);

        target.userData.phase = Math.random() * Math.PI * 2;
        scene.add(target);
        targets.push(target);
        spawnTarget(target);
      }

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
        // Bright red laser bolt, visible briefly from the muzzle in the shot direction.
        const laserLength = 12;
        const laserGeometry = new THREE.CylinderGeometry(0.012, 0.012, laserLength, 8);
        const laserMaterial = new THREE.MeshBasicMaterial({
          color: 0xff172a,
          transparent: true,
          opacity: 0.98,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const laser = new THREE.Mesh(laserGeometry, laserMaterial);
        const laserDirection = direction.clone().normalize();
        laser.position.copy(origin).addScaledVector(laserDirection, laserLength / 2);
        laser.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), laserDirection);
        scene.add(laser);
        window.setTimeout(() => {
          scene.remove(laser);
          laserGeometry.dispose();
          laserMaterial.dispose();
        }, 140);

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
          const origin = new THREE.Vector3(0, 0.015, -0.43).applyMatrix4(controller.matrixWorld);
          shootFrom(origin, direction);
        });
        makeBlaster(controller);
        scene.add(controller);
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

      // Use the browser's WebXR API directly instead of importing Three.js's VRButton addon.
      const vrButton = document.createElement("button");
      vrButton.type = "button";
      vrButton.textContent = "ENTER VR";
      Object.assign(vrButton.style, {
        position: "fixed",
        left: "50%",
        bottom: "26px",
        transform: "translateX(-50%)",
        padding: "14px 24px",
        border: "1px solid rgba(103,232,249,.7)",
        borderRadius: "999px",
        background: "#0891b2",
        color: "white",
        font: "600 15px system-ui",
        letterSpacing: ".02em",
        cursor: "pointer",
        zIndex: "20",
      });
      const enterVR = async () => {
        const xr = (navigator as any).xr;
        if (!xr) {
          setStatus("Ši naršyklė nepalaiko WebXR. Atidaryk žaidimą Meta Quest Browser.");
          return;
        }
        try {
          const supported = await xr.isSessionSupported("immersive-vr");
          if (!supported) {
            setStatus("VR režimas šiame įrenginyje nepasiekiamas.");
            return;
          }
          const session = await xr.requestSession("immersive-vr", {
            optionalFeatures: ["local-floor", "bounded-floor"],
          });
          await renderer.xr.setSession(session);
        } catch (error) {
          console.error("WebXR session error:", error);
          setStatus("Nepavyko įjungti VR. Patikrink naršyklės VR leidimus.");
        }
      };
      vrButton.addEventListener("click", enterVR);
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
        vrButton.removeEventListener("click", enterVR);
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
