"use client";

import { useEffect, useRef, useState } from "react";

export default function VRShooter() {
  const hostRef = useRef<HTMLDivElement>(null);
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

      renderer.xr.addEventListener("sessionstart", () => setStatus("VR režimas įjungtas. Mėgaukis pasivaikščiojimu po pievą."));
      renderer.xr.addEventListener("sessionend", () => setStatus("VR režimas išjungtas. Gali vėl paspausti „Enter VR“."));

      // A cube falls from the sky every five seconds and rests on the meadow.
      // Smaller cubes are easier to grab with either Quest controller.
      const cubeGeometry = new THREE.BoxGeometry(0.42, 0.42, 0.42);
      const cubeMaterial = new THREE.MeshStandardMaterial({
        color: 0xe7a93b,
        roughness: 0.72,
        metalness: 0.05,
      });
      const fallingCubes: any[] = [];
      // Visible, simple low-poly hands attached to the Quest controller grip poses.
      const leftController = renderer.xr.getControllerGrip(0);
      const rightController = renderer.xr.getControllerGrip(1);
      scene.add(leftController, rightController);
      const handMaterial = new THREE.MeshStandardMaterial({ color: 0xd9a078, roughness: 0.85 });
      const makeSimpleHand = (isLeft: boolean) => {
        const hand = new THREE.Group();
        // One continuous hand silhouette: wrist, palm, four fingers and side thumb.
        // This avoids the disconnected "fingers sitting on top of knuckles" look.
        const outline = new THREE.Shape();
        const mirror = isLeft ? 1 : -1;
        outline.moveTo(-0.043, -0.105);
        outline.quadraticCurveTo(-0.052, -0.055, -0.060, 0.005);
        outline.quadraticCurveTo(-0.064, 0.035, -0.087, 0.065);
        outline.quadraticCurveTo(-0.102, 0.085, -0.092, 0.105);
        outline.quadraticCurveTo(-0.081, 0.123, -0.065, 0.110);
        outline.lineTo(-0.040, 0.078);
        outline.lineTo(-0.038, 0.205);
        outline.quadraticCurveTo(-0.037, 0.229, -0.022, 0.230);
        outline.quadraticCurveTo(-0.006, 0.230, -0.005, 0.207);
        outline.lineTo(0.000, 0.245);
        outline.quadraticCurveTo(0.003, 0.264, 0.018, 0.262);
        outline.quadraticCurveTo(0.033, 0.260, 0.032, 0.239);
        outline.lineTo(0.035, 0.207);
        outline.lineTo(0.041, 0.225);
        outline.quadraticCurveTo(0.047, 0.243, 0.061, 0.238);
        outline.quadraticCurveTo(0.075, 0.233, 0.069, 0.211);
        outline.lineTo(0.061, 0.177);
        outline.lineTo(0.069, 0.190);
        outline.quadraticCurveTo(0.080, 0.204, 0.092, 0.194);
        outline.quadraticCurveTo(0.104, 0.184, 0.093, 0.164);
        outline.lineTo(0.067, 0.105);
        outline.quadraticCurveTo(0.063, 0.080, 0.057, 0.055);
        outline.quadraticCurveTo(0.054, 0.025, 0.047, -0.005);
        outline.lineTo(0.043, -0.105);
        outline.quadraticCurveTo(0, -0.122, -0.043, -0.105);
        const handGeometry = new THREE.ExtrudeGeometry(outline, {
          depth: 0.025,
          bevelEnabled: true,
          bevelSegments: 3,
          steps: 1,
          bevelSize: 0.006,
          bevelThickness: 0.005,
          curveSegments: 8,
        });
        const handMesh = new THREE.Mesh(handGeometry, handMaterial);
        // Shape's vertical axis becomes the controller's forward direction.
        handMesh.rotation.x = -Math.PI / 2;
        // Mirror only across the palm width; never flip the fingers toward the wrist.
        handMesh.scale.x = isLeft ? 1 : -1;
        hand.add(handMesh);

        // A small natural thumb pad blends into the palm edge.
        const thumbPad = new THREE.Mesh(
          new THREE.SphereGeometry(0.024, 12, 10),
          handMaterial
        );
        // Thumb starts on the same anatomical side in local space;
        // the right-hand mesh mirroring above flips it to the opposite side.
        thumbPad.position.set(-0.062, -0.012, -0.015);
        thumbPad.scale.set(0.8, 0.75, 1.15);
        hand.add(thumbPad);
        return hand;
      };
      const leftHandModel = makeSimpleHand(true);
      const rightHandModel = makeSimpleHand(false);
      leftController.add(leftHandModel);
      rightController.add(rightHandModel);
      leftHandModel.position.set(0, -0.025, -0.035);
      rightHandModel.position.set(0, -0.025, -0.035);
      const playerPosition = new THREE.Vector3();
      const leftHandPosition = new THREE.Vector3();
      const rightHandPosition = new THREE.Vector3();
      let caughtCubes = 0;

      const spawnCube = () => {
        const xrCamera = renderer.xr.getCamera(camera);
        xrCamera.getWorldPosition(playerPosition);
        const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
        // Spawn directly above the player's head, not off to the side.
        cube.position.set(playerPosition.x, playerPosition.y + 5.5, playerPosition.z);
        cube.rotation.set(Math.random() * 0.5, Math.random() * Math.PI, Math.random() * 0.5);
        cube.userData.fallSpeed = 4.5 + Math.random() * 1.5;
        cube.userData.targetX = playerPosition.x;
        cube.userData.targetZ = playerPosition.z;
        scene.add(cube);
        fallingCubes.push(cube);
      };
      const cubeTimer = window.setInterval(spawnCube, 5000);
      const clock = new THREE.Clock();
      renderer.setAnimationLoop(() => {
        const delta = Math.min(clock.getDelta(), 0.05);
        leftController.updateMatrixWorld(true);
        rightController.updateMatrixWorld(true);
        leftController.getWorldPosition(leftHandPosition);
        rightController.getWorldPosition(rightHandPosition);

        for (let i = fallingCubes.length - 1; i >= 0; i--) {
          const cube = fallingCubes[i];
          if (cube.position.y > 0.48) {
            // Keep tracking the player so the cube really falls onto their current position.
            const xrCamera = renderer.xr.getCamera(camera);
            xrCamera.getWorldPosition(playerPosition);
            cube.userData.targetX = playerPosition.x;
            cube.userData.targetZ = playerPosition.z;
            cube.position.x += (cube.userData.targetX - cube.position.x) * Math.min(1, delta * 2.5);
            cube.position.z += (cube.userData.targetZ - cube.position.z) * Math.min(1, delta * 2.5);
            cube.position.y = Math.max(0.48, cube.position.y - cube.userData.fallSpeed * delta);
            cube.rotation.x += delta * 0.45;
            cube.rotation.z += delta * 0.3;
          }

          // Bring either VR controller close to a cube to catch it.
          // A generous grab radius makes catching forgiving in VR.
          if (cube.position.distanceTo(leftHandPosition) < 0.62 ||
              cube.position.distanceTo(rightHandPosition) < 0.62) {
            scene.remove(cube);
            fallingCubes.splice(i, 1);
            caughtCubes++;
            setStatus(`Pagavai kubą! Iš viso pagauta: ${caughtCubes}. Prinešk ranką prie kito kubo.`);
          }
        }
        renderer.render(scene, camera);
      });
      animationStarted = true;

      cleanup = () => {
        window.clearInterval(cubeTimer);
        window.removeEventListener("resize", onResize);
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
          <div className="text-xs font-semibold uppercase tracking-[.22em] text-emerald-300">QUEST 3 · NATURE</div>
          <h1 className="mt-1 text-xl font-black sm:text-2xl">ŽALIA PIEVA</h1>
          <p className="mt-1 max-w-xs text-xs text-slate-300">Rami natūrali aplinka su aukšta žole, medžiais ir kalvomis.</p>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-24 left-1/2 w-[min(92vw,480px)] -translate-x-1/2 rounded-xl border border-white/10 bg-slate-950/75 px-4 py-3 text-center text-sm text-slate-200 backdrop-blur">
        {status}
        <div className="mt-1 text-xs text-slate-400">Kubą pagausi prinešęs matomą ranką prie jo (maždaug per pusę metro).</div>
      </div>
      {!vrReady && <div className="pointer-events-none absolute bottom-5 left-0 right-0 text-center text-xs text-slate-400">Kraunama VR scena…</div>}
    </main>
  );
}
