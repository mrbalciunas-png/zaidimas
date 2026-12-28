"use client";

import { useEffect, useRef, useState } from "react";

export default function VRShooter() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Paspausk „Enter VR“ ir pradėk žaidimą.");
  const [vrReady, setVrReady] = useState(false);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);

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
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.xr.setReferenceSpaceType("local-floor");
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      host.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xdaf0ff, 0x526b37, 1.8));
      const keyLight = new THREE.DirectionalLight(0xfff1d2, 2.5);
      keyLight.position.set(-18, 28, 12);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -35;
      keyLight.shadow.camera.right = 35;
      keyLight.shadow.camera.top = 35;
      keyLight.shadow.camera.bottom = -35;
      scene.add(keyLight);

      // Soft, uneven meadow ground instead of the old neon shooting-range floor.
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(110, 110, 1, 1),
        new THREE.MeshStandardMaterial({ color: 0x557d38, roughness: 1 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.055;
      ground.receiveShadow = true;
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
      const cubeGeometry = new THREE.BoxGeometry(0.32, 0.32, 0.32);
      const cubeColors = [
        { name: "MĖLYNAS", color: 0x35a7ff, portal: 0x168cff },
        { name: "ŽALIAS", color: 0x42df83, portal: 0x18c96b },
        { name: "ROŽINIS", color: 0xff5ebc, portal: 0xf02c9b },
      ];
      const fallingCubes: any[] = [];
      let nextColor = 0;
      const portals: any[] = [];
      cubeColors.forEach((entry, index) => {
        const group = new THREE.Group();
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.05, 0.13, 12, 40),
          new THREE.MeshStandardMaterial({ color: entry.portal, emissive: entry.portal, emissiveIntensity: 1.1, roughness: 0.35 })
        );
        group.add(ring);
        const inner = new THREE.Mesh(
          new THREE.CircleGeometry(0.91, 40),
          new THREE.MeshBasicMaterial({ color: entry.portal, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
        );
        group.add(inner);
        group.position.set((index - 1) * 3.2, 1.55, -13);
        scene.add(group);
        portals.push({ group, ring, color: entry.color, name: entry.name, radius: 1.12 });
      });
      // Controller grip poses hold the hand models; target-ray controllers provide grab/release events.
      const leftController = renderer.xr.getControllerGrip(0);
      const rightController = renderer.xr.getControllerGrip(1);
      const leftRay = renderer.xr.getController(0);
      const rightRay = renderer.xr.getController(1);
      scene.add(leftController, rightController, leftRay, rightRay);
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

        return hand;
      };
      // Quest grip index ordering can differ across runtimes; swap the mirrored
      // hand meshes so each controller shows the matching anatomical hand.
      const leftHandModel = makeSimpleHand(false);
      const rightHandModel = makeSimpleHand(true);
      leftController.add(leftHandModel);
      rightController.add(rightHandModel);
      leftHandModel.position.set(0, -0.025, -0.035);
      rightHandModel.position.set(0, -0.025, -0.035);
      const playerPosition = new THREE.Vector3();
      const leftHandPosition = new THREE.Vector3();
      const rightHandPosition = new THREE.Vector3();
      let caughtCubes = 0;
      // A real 3D scoreboard is required: ordinary HTML overlays are not visible in immersive WebXR.
      let scoreValue = 0;
      let hitValue = 0;
      let missValue = 0;
      const scoreCanvas = document.createElement("canvas");
      scoreCanvas.width = 768;
      scoreCanvas.height = 384;
      const scoreContext = scoreCanvas.getContext("2d")!;
      const scoreTexture = new THREE.CanvasTexture(scoreCanvas);
      scoreTexture.colorSpace = THREE.SRGBColorSpace;
      const scoreBoard = new THREE.Group();
      const scorePanel = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, 0.675),
        new THREE.MeshBasicMaterial({ map: scoreTexture, transparent: true, depthTest: false, side: THREE.DoubleSide })
      );
      scoreBoard.add(scorePanel);
      scoreBoard.renderOrder = 20;
      scene.add(scoreBoard);
      const drawScoreBoard = () => {
        scoreContext.clearRect(0, 0, scoreCanvas.width, scoreCanvas.height);
        scoreContext.fillStyle = "rgba(7, 18, 30, 0.88)";
        scoreContext.beginPath();
        scoreContext.roundRect(8, 8, 752, 368, 34);
        scoreContext.fill();
        scoreContext.strokeStyle = "#67e8f9";
        scoreContext.lineWidth = 5;
        scoreContext.stroke();
        scoreContext.textAlign = "center";
        scoreContext.fillStyle = "#67e8f9";
        scoreContext.font = "bold 34px Arial";
        scoreContext.fillText("REZULTATAS", 384, 65);
        scoreContext.fillStyle = "#ffffff";
        scoreContext.font = "bold 112px Arial";
        scoreContext.fillText(String(scoreValue), 384, 190);
        scoreContext.font = "bold 34px Arial";
        scoreContext.fillStyle = "#4ade80";
        scoreContext.fillText("PATAIKYMAI: " + hitValue, 230, 290);
        scoreContext.fillStyle = "#fb7185";
        scoreContext.fillText("NEPATAIKYMAI: " + missValue, 540, 290);
        scoreTexture.needsUpdate = true;
      };
      const changeScore = (points: number, hit: boolean) => {
        scoreValue = Math.max(0, scoreValue + points);
        if (hit) hitValue++;
        else missValue++;
        setScore(scoreValue);
        setHits(hitValue);
        setMisses(missValue);
        drawScoreBoard();
      };
      drawScoreBoard();

      const spawnCube = () => {
        const xrCamera = renderer.xr.getCamera(camera);
        xrCamera.getWorldPosition(playerPosition);
        const entry = cubeColors[nextColor % cubeColors.length];
        nextColor++;
        const cube = new THREE.Mesh(cubeGeometry, new THREE.MeshStandardMaterial({
          color: entry.color, roughness: 0.55, metalness: 0.08, emissive: entry.color, emissiveIntensity: 0.12
        }));
        cube.userData.colorName = entry.name;
        cube.userData.colorValue = entry.color;
        cube.userData.held = false;
        cube.userData.thrown = false;
        cube.userData.velocity = new THREE.Vector3();
        // Spawn above the player; each cube has a color matching one portal.
        cube.position.set(playerPosition.x, playerPosition.y + 5.5, playerPosition.z);
        cube.rotation.set(Math.random() * 0.5, Math.random() * Math.PI, Math.random() * 0.5);
        cube.userData.fallSpeed = 4.5 + Math.random() * 1.5;
        cube.castShadow = true;
        cube.receiveShadow = true;
        cube.userData.targetX = playerPosition.x;
        cube.userData.targetZ = playerPosition.z;
        scene.add(cube);
        fallingCubes.push(cube);
      };
      let heldCube: any = null;
      let holdingController: any = null;
      let lastHandPosition = new THREE.Vector3();
      let handVelocity = new THREE.Vector3();
      const grabFrom = (controller: any) => {
        if (heldCube) return;
        const handPos = new THREE.Vector3();
        controller.getWorldPosition(handPos);
        let nearest: any = null;
        let nearestDistance = 0.72;
        for (const cube of fallingCubes) {
          if (cube.userData.held || cube.userData.scored) continue;
          const d = cube.position.distanceTo(handPos);
          if (d < nearestDistance) { nearest = cube; nearestDistance = d; }
        }
        if (!nearest) return;
        heldCube = nearest;
        holdingController = controller;
        heldCube.userData.held = true;
        heldCube.userData.thrown = false;
        heldCube.userData.velocity.set(0, 0, 0);
        controller.worldToLocal(heldCube.position.copy(heldCube.position));
        controller.add(heldCube);
        heldCube.position.set(0, 0, -0.22);
        heldCube.rotation.set(0, 0, 0);
        lastHandPosition.copy(handPos);
        setStatus(`Laikai ${heldCube.userData.colorName} kubą. Mesk į tokios pat spalvos portalą!`);
      };
      const releaseHeld = () => {
        if (!heldCube || !holdingController) return;
        const worldPos = new THREE.Vector3();
        holdingController.getWorldPosition(worldPos);
        holdingController.remove(heldCube);
        scene.add(heldCube);
        heldCube.position.copy(worldPos);
        heldCube.userData.held = false;
        heldCube.userData.thrown = true;
        heldCube.userData.velocity.copy(handVelocity).multiplyScalar(2.35);
        if (heldCube.userData.velocity.length() > 13) heldCube.userData.velocity.setLength(13);
        heldCube.userData.velocity.z -= 1.2;
        heldCube.userData.spin = new THREE.Vector3(handVelocity.z * 0.35, handVelocity.x * 0.35, handVelocity.y * 0.2);
        heldCube.userData.flightTime = 0;
        heldCube = null;
        holdingController = null;
        setStatus("Kubas paleistas! Nusitaikyk į atitinkamos spalvos portalą.");
      };
      [leftRay, rightRay].forEach((controller) => {
        controller.addEventListener("squeezestart", () => grabFrom(controller));
        controller.addEventListener("squeezeend", releaseHeld);
        controller.addEventListener("selectstart", () => grabFrom(controller));
        controller.addEventListener("selectend", releaseHeld);
      });
      const cubeTimer = window.setInterval(spawnCube, 5000);
      const clock = new THREE.Clock();
      renderer.setAnimationLoop(() => {
        const delta = Math.min(clock.getDelta(), 0.05);
        leftController.updateMatrixWorld(true);
        rightController.updateMatrixWorld(true);
        leftController.getWorldPosition(leftHandPosition);
        rightController.getWorldPosition(rightHandPosition);
        if (holdingController) {
          const currentHand = new THREE.Vector3();
          holdingController.getWorldPosition(currentHand);
          handVelocity.copy(currentHand).sub(lastHandPosition).divideScalar(Math.max(delta, 0.001));
          lastHandPosition.copy(currentHand);
        }

        for (let i = fallingCubes.length - 1; i >= 0; i--) {
          const cube = fallingCubes[i];
          if (cube.userData.held) continue;
          if (cube.userData.thrown) {
            cube.userData.flightTime += delta;
            cube.position.addScaledVector(cube.userData.velocity, delta);
            cube.userData.velocity.y -= 9.81 * delta;
            cube.userData.velocity.multiplyScalar(Math.max(0, 1 - 0.08 * delta));
            cube.rotation.x += delta * (4 + (cube.userData.spin?.x || 0));
            cube.rotation.y += delta * (3 + (cube.userData.spin?.y || 0));
            cube.rotation.z += delta * (cube.userData.spin?.z || 0);
            for (const portal of portals) {
              const portalPos = portal.group.position;
              const dx = cube.position.x - portalPos.x;
              const dy = cube.position.y - portalPos.y;
              const dz = cube.position.z - portalPos.z;
              if (!cube.userData.scored && Math.abs(dz) < 0.32 && Math.hypot(dx, dy) < portal.radius) {
                cube.userData.scored = true;
                scene.remove(cube);
                fallingCubes.splice(i, 1);
                if (cube.userData.colorValue === portal.color) {
                  setScore((value) => value + 10);
                  setHits((value) => value + 1);
                  setStatus(`+10 taškų! ${portal.name} kubas pataikė į savo portalą!`);
                } else {
                  setScore((value) => Math.max(0, value - 5));
                  setMisses((value) => value + 1);
                  setStatus(`-5 taškai! ${cube.userData.colorName} kubas pateko į ne tą portalą.`);
                }
                break;
              }
            }
            if (cube.userData.scored) continue;
            if (cube.position.y < -2 || cube.position.z < -30 || cube.position.length() > 90 || cube.userData.flightTime > 8) {
              scene.remove(cube);
              fallingCubes.splice(i, 1);
              if (!cube.userData.scored) {
                setScore((value) => Math.max(0, value - 3));
                setMisses((value) => value + 1);
                setStatus("-3 taškai! Kubas nepataikė į jokį portalą.");
              }
            }
            continue;
          }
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

          // Cubes stay in the meadow until grabbed with the controller grip/trigger.

        }
        const xrCameraForBoard = renderer.xr.getCamera(camera);
        const boardPosition = new THREE.Vector3();
        const boardDirection = new THREE.Vector3();
        const boardUp = new THREE.Vector3();
        xrCameraForBoard.getWorldPosition(boardPosition);
        xrCameraForBoard.getWorldDirection(boardDirection);
        boardUp.set(0, 1, 0).applyQuaternion(xrCameraForBoard.quaternion);
        scoreBoard.position.copy(boardPosition).addScaledVector(boardDirection, 1.75).addScaledVector(boardUp, -0.48);
        scoreBoard.quaternion.copy(xrCameraForBoard.quaternion);
        portals.forEach((portal, index) => {
          portal.ring.rotation.z += delta * (index % 2 ? -0.35 : 0.35);
          portal.ring.material.emissiveIntensity = 0.85 + Math.sin(clock.elapsedTime * 2.2 + index) * 0.25;
        });
        renderer.render(scene, camera);
      });
      animationStarted = true;

      cleanup = () => {
        window.clearInterval(cubeTimer);
        [leftRay, rightRay].forEach((controller) => {
          controller.removeEventListener("squeezestart", () => grabFrom(controller));
          controller.removeEventListener("squeezeend", releaseHeld);
          controller.removeEventListener("selectstart", () => grabFrom(controller));
          controller.removeEventListener("selectend", releaseHeld);
        });
        window.removeEventListener("resize", onResize);
          vrButton.removeEventListener("click", enterVR);
        renderer.setAnimationLoop(null);
        if (renderer.xr.isPresenting) renderer.xr.getSession()?.end();
        renderer.dispose();
        scoreTexture.dispose();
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
        <div className="rounded-2xl border border-white/15 bg-slate-950/80 px-4 py-3 text-right shadow-xl backdrop-blur min-w-[132px]">
          <div className="text-[10px] font-bold uppercase tracking-[.2em] text-cyan-300">REZULTATAS</div>
          <div className="text-3xl font-black tabular-nums">{score}</div>
          <div className="mt-1 text-xs text-emerald-300">Pataikymai: {hits}</div>
          <div className="text-xs text-rose-300">Nepataikymai: {misses}</div>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-24 left-1/2 w-[min(92vw,480px)] -translate-x-1/2 rounded-xl border border-white/10 bg-slate-950/75 px-4 py-3 text-center text-sm text-slate-200 backdrop-blur">
        {status}
        <div className="mt-1 text-xs text-slate-400">Prieik prie kubo ir spausk pultelio griebimo mygtuką. Atleisk, kad mestum į tos pačios spalvos portalą.</div>
      </div>
      {!vrReady && <div className="pointer-events-none absolute bottom-5 left-0 right-0 text-center text-xs text-slate-400">Kraunama VR scena…</div>}
    </main>
  );
}
