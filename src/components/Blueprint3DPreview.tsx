import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Layers, Pause, Play, RotateCcw } from 'lucide-react';

interface Props {
  modelKind: 'drone' | 'car' | 'bench';
  title: string;
}

function buildDrone(root: THREE.Group, propellers: THREE.Object3D[], explodeParts: Array<{ obj: THREE.Object3D; baseY: number; offset: number }>) {
  const carbon = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.35 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.5, roughness: 0.25 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.22 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 });
  const batteryMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.15, roughness: 0.45 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.1, roughness: 0.3, transparent: true, opacity: 0.88 });

  // Center PDB plate
  const plateGeo = new THREE.BoxGeometry(1.15, 0.08, 1.15);
  const bottomPlate = new THREE.Mesh(plateGeo, carbon);
  bottomPlate.position.y = 0.55;
  bottomPlate.castShadow = true;
  root.add(bottomPlate);

  // Arms in X formation
  const armGeo = new THREE.BoxGeometry(2.85, 0.1, 0.2);
  const arm1 = new THREE.Mesh(armGeo, carbon);
  arm1.position.y = 0.58;
  arm1.rotation.y = Math.PI / 4;
  arm1.castShadow = true;
  root.add(arm1);

  const arm2 = new THREE.Mesh(armGeo, carbon);
  arm2.position.y = 0.58;
  arm2.rotation.y = -Math.PI / 4;
  arm2.castShadow = true;
  root.add(arm2);

  // Landing skids
  const skidGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.52, 12);
  const runnerGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.6, 12);
  runnerGeo.rotateX(Math.PI / 2);
  [-0.48, 0.48].forEach((x) => {
    const legA = new THREE.Mesh(skidGeo, darkMetal);
    legA.position.set(x, 0.28, 0.38);
    root.add(legA);
    const legB = new THREE.Mesh(skidGeo, darkMetal);
    legB.position.set(x, 0.28, -0.38);
    root.add(legB);
    const runner = new THREE.Mesh(runnerGeo, darkMetal);
    runner.position.set(x, 0.04, 0);
    runner.castShadow = true;
    root.add(runner);
  });

  // LiPo battery slung under center
  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 1.1), batteryMat);
  battery.position.y = 0.36;
  battery.castShadow = true;
  root.add(battery);
  explodeParts.push({ obj: battery, baseY: 0.36, offset: -0.2 });

  // Flight Controller PCB stack
  const fcGroup = new THREE.Group();
  fcGroup.position.y = 0.72;
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.66), new THREE.MeshStandardMaterial({ color: 0x0b3a4a, roughness: 0.4, metalness: 0.2 }));
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.24), darkMetal);
  mcu.position.y = 0.045;
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 8, 24), accent);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = 0.032;
  fcGroup.add(pcb, mcu, ledRing);
  root.add(fcGroup);
  explodeParts.push({ obj: fcGroup, baseY: 0.72, offset: 0.55 });

  // Canopy dome
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), accent);
  canopy.position.y = 0.9;
  canopy.castShadow = true;
  root.add(canopy);
  explodeParts.push({ obj: canopy, baseY: 0.9, offset: 0.95 });

  // 4 Brushless motors + spinning propellers
  const r = 1.02;
  const coords = [
    [r, r],
    [-r, r],
    [r, -r],
    [-r, -r],
  ];
  coords.forEach(([x, z], idx) => {
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 20), idx < 2 ? accent : gold);
    bell.position.set(x, 0.72, z);
    bell.castShadow = true;
    root.add(bell);

    const prop = new THREE.Group();
    prop.position.set(x, 0.88, z);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.02, 0.12), bladeMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 12), darkMetal);
    prop.add(blade, hub);
    root.add(prop);
    propellers.push(prop);
    explodeParts.push({ obj: prop, baseY: 0.88, offset: 0.45 });
  });
}

function buildRcCar(root: THREE.Group, wheels: THREE.Object3D[], explodeParts: Array<{ obj: THREE.Object3D; baseY: number; offset: number }>) {
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.35, roughness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.3 });
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.45, metalness: 0.15 });
  const espMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.25, metalness: 0.5 });

  // Lower deck
  const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 2.25), deckMat);
  lowerDeck.position.y = 0.34;
  lowerDeck.castShadow = true;
  root.add(lowerDeck);

  // Brass standoffs
  const postGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.44, 10);
  [
    [-0.52, -0.82],
    [0.52, -0.82],
    [-0.52, 0.82],
    [0.52, 0.82],
  ].forEach(([x, z]) => {
    const post = new THREE.Mesh(postGeo, rimMat);
    post.position.set(x, 0.58, z);
    root.add(post);
  });

  // Upper deck
  const upperGroup = new THREE.Group();
  upperGroup.position.y = 0.8;
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 2.05), deckMat);
  upperDeck.castShadow = true;
  upperGroup.add(upperDeck);

  // ESP32 dev board
  const espPcb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.8), pcbMat);
  espPcb.position.set(-0.22, 0.06, -0.1);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.3), espMat);
  shield.position.set(-0.22, 0.1, -0.2);
  upperGroup.add(espPcb, shield);

  // L298N Motor driver with heatsink
  const l298n = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.52), redMat);
  l298n.position.set(0.26, 0.06, 0.42);
  const heatsink = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.2), espMat);
  heatsink.position.set(0.26, 0.22, 0.48);
  upperGroup.add(l298n, heatsink);

  // Battery pack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 0.46), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 }));
  pack.position.set(0, 0.14, 0.82);
  upperGroup.add(pack);

  // HC-SR04 Ultrasonic Sensor on Servo Pan Mount
  const servo = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.34), cyanMat);
  servo.position.set(0, 0.16, -0.78);
  const usPcb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.06), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }));
  usPcb.position.set(0, 0.38, -0.84);
  const eyeGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.16, 18);
  eyeGeo.rotateX(Math.PI / 2);
  const eyeL = new THREE.Mesh(eyeGeo, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 }));
  eyeL.position.set(-0.18, 0.38, -0.92);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.18;
  upperGroup.add(servo, usPcb, eyeL, eyeR);

  root.add(upperGroup);
  explodeParts.push({ obj: upperGroup, baseY: 0.8, offset: 0.72 });

  // 4 Wheels + yellow rims
  const wheelPositions = [
    [-0.82, 0.32, -0.72],
    [0.82, 0.32, -0.72],
    [-0.82, 0.32, 0.72],
    [0.82, 0.32, 0.72],
  ];
  const tireGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.26, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.28, 16);
  rimGeo.rotateZ(Math.PI / 2);
  wheelPositions.forEach(([x, y, z]) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wg.add(tire, rim);
    root.add(wg);
    wheels.push(wg);
  });
}

function buildBench(root: THREE.Group, explodeParts: Array<{ obj: THREE.Object3D; baseY: number; offset: number }>) {
  // Base desk mat
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.06, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.08 })
  );
  mat.position.y = 0.03;
  mat.receiveShadow = true;
  root.add(mat);

  // 830-Point Breadboard
  const bb = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.12, 0.88),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
  );
  bb.position.set(-0.25, 0.12, 0.38);
  bb.castShadow = true;
  root.add(bb);

  // Power rails stripes
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.01, 0.03), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
  redStripe.position.set(-0.25, 0.185, 0.72);
  const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.01, 0.03), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
  blueStripe.position.set(-0.25, 0.185, 0.04);
  root.add(redStripe, blueStripe);

  // Arduino / ESP32 PCB on breadboard side
  const devBoard = new THREE.Group();
  devBoard.position.set(-0.85, 0.18, -0.52);
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.06, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.25 })
  );
  const chip = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.08, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5 })
  );
  chip.position.set(0.08, 0.06, 0.04);
  const usb = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 })
  );
  usb.position.set(-0.46, 0.1, 0);
  devBoard.add(pcb, chip, usb);
  root.add(devBoard);
  explodeParts.push({ obj: devBoard, baseY: 0.18, offset: 0.55 });

  // Angled 16x2 LCD Display
  const lcdGroup = new THREE.Group();
  lcdGroup.position.set(0.72, 0.34, -0.46);
  lcdGroup.rotation.x = -0.35;
  const lcdPcb = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.52, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 })
  );
  const lcdScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.34, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.5, roughness: 0.2 })
  );
  lcdScreen.position.z = 0.04;
  lcdGroup.add(lcdPcb, lcdScreen);
  root.add(lcdGroup);
  explodeParts.push({ obj: lcdGroup, baseY: 0.34, offset: 0.6 });

  // Curved jumper wires
  const wireConfigs = [
    { start: [-0.55, 0.24, -0.2], end: [-0.45, 0.18, 0.25], color: 0xef4444 },
    { start: [-0.35, 0.24, -0.2], end: [-0.22, 0.18, 0.35], color: 0x06b6d4 },
    { start: [-0.15, 0.24, -0.2], end: [0.42, 0.35, -0.4], color: 0xf59e0b },
    { start: [0.1, 0.24, 0.35], end: [0.7, 0.28, -0.35], color: 0x3b82f6 },
  ];
  wireConfigs.forEach(({ start, end, color }) => {
    const mid = [(start[0] + end[0]) / 2, 0.62, (start[2] + end[2]) / 2];
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(start[0], start[1], start[2]),
      new THREE.Vector3(mid[0], mid[1], mid[2]),
      new THREE.Vector3(end[0], end[1], end[2])
    );
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.018, 8, false),
      new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
    );
    root.add(tube);
  });
}

export function Blueprint3DPreview({ modelKind, title }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [spinning, setSpinning] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [webglError, setWebglError] = useState(false);

  const spinningRef = useRef(spinning);
  const explodedRef = useRef(exploded);
  spinningRef.current = spinning;
  explodedRef.current = exploded;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(gpuStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 380);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b152b);
    scene.fog = new THREE.Fog(0x0b152b, 8, 18);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(42, (container.clientWidth || 640) / (container.clientHeight || 380), 0.1, 60);
    camera.position.set(3.2, 2.5, 3.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 0.45, 0);
    controls.minDistance = 2.0;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.update();

    // Lighting rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ed, 2.1);
    key.position.set(4.2, 6.0, 3.5);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x22d3ee, 0.85);
    rim.position.set(-4.0, 2.8, -3.2);
    scene.add(rim);

    // Subtle floor grid
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7, 48),
      new THREE.MeshStandardMaterial({ color: 0x0f1d38, roughness: 0.9, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(10, 20, 0x1e3a5f, 0x132645);
    grid.position.y = 0.005;
    scene.add(grid);

    // Build selected assembly
    const assembly = new THREE.Group();
    const propellers: THREE.Object3D[] = [];
    const wheels: THREE.Object3D[] = [];
    const explodeParts: Array<{ obj: THREE.Object3D; baseY: number; offset: number }> = [];

    if (modelKind === 'drone') {
      buildDrone(assembly, propellers, explodeParts);
    } else if (modelKind === 'car') {
      buildRcCar(assembly, wheels, explodeParts);
    } else {
      buildBench(assembly, explodeParts);
    }
    scene.add(assembly);

    let rafId = 0;
    let disposed = false;
    let explodeT = 0;

    const renderFrame = () => {
      if (disposed) return;
      controls.update();

      const targetExplode = explodedRef.current ? 1 : 0;
      explodeT += (targetExplode - explodeT) * 0.12;
      explodeParts.forEach(({ obj, baseY, offset }) => {
        obj.position.y = baseY + offset * explodeT;
      });

      if (spinningRef.current) {
        assembly.rotation.y += isSoftwareGl ? 0.015 : 0.006;
        propellers.forEach((p, idx) => {
          p.rotation.y += idx % 2 === 0 ? 0.35 : -0.35;
        });
        wheels.forEach((w) => {
          w.rotation.x += 0.03;
        });
      }

      renderer.render(scene, camera);
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const requestOnce = () => {
      if (isSoftwareGl && !disposed) {
        requestAnimationFrame(renderFrame);
      }
    };

    controls.addEventListener('change', requestOnce);

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderFrame();
    });
    ro.observe(container);

    renderFrame();

    // Gentle software-GL fallback interval only if spinning
    const softTimer = isSoftwareGl
      ? window.setInterval(() => {
          if (spinningRef.current || Math.abs((explodedRef.current ? 1 : 0) - explodeT) > 0.02) {
            renderFrame();
          }
        }, 120)
      : 0;

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (softTimer) clearInterval(softTimer);
      ro.disconnect();
      controls.removeEventListener('change', requestOnce);
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [modelKind, resetTick]);

  if (webglError) {
    return (
      <div className="rounded-xl border border-[#DCE4F0] dark:border-[#1E3A5F] bg-[#0B152B] p-10 text-center text-sm text-[#CBD5E1]">
        Interactive 3D preview is unavailable in this browser context. Inspect the Circuit Diagram and Pin Connections tabs instead.
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden border border-[#1E3A5F] bg-[#0B152B]">
      <div
        ref={mountRef}
        className="w-full h-[380px] sm:h-[430px] cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D model of ${title}`}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#060D1F] border-t border-[#172544] text-xs text-[#CBD5E1]">
        <span className="font-mono text-[#94A3B8]">
          Drag to orbit · Scroll to zoom · {modelKind === 'drone' ? 'F450 Quadcopter' : modelKind === 'car' ? '4WD ESP32 Rover' : 'Bench Prototype'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSpinning((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#13213F] hover:bg-[#1E3A5F] text-white font-medium transition-colors"
          >
            {spinning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {spinning ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => setExploded((e) => !e)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors ${
              exploded ? 'bg-[#06B6D4] text-[#060D1F]' : 'bg-[#13213F] hover:bg-[#1E3A5F] text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {exploded ? 'Assemble' : 'Explode'}
          </button>
          <button
            type="button"
            onClick={() => setResetTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#13213F] hover:bg-[#1E3A5F] text-white font-medium transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
