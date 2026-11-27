import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Box, GitBranch, Grid3X3, Sun, CircleDot, Maximize2, RotateCcw } from 'lucide-react';

export default function ArmViewport3D({ joints, kinematics, latencyMs }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const modelGroupRef = useRef(null);
  const skeletonGroupRef = useRef(null);
  const gridRef = useRef(null);
  const envelopeRef = useRef(null);
  const dirLightRef = useRef(null);
  const robotJointsRef = useRef({
    base: null,
    shoulder: null,
    elbow: null,
    wrist: null,
    gripper: null,
  });
  const modelBoundsRef = useRef({ center: new THREE.Vector3(0, 80, 0), radius: 260 });

  const [viewMode, setViewMode] = useState('cad'); // 'cad' | 'skeleton'
  const [showGrid, setShowGrid] = useState(true);
  const [showShadows, setShowShadows] = useState(true);
  const [showEnvelope, setShowEnvelope] = useState(true);
  const [fps, setFps] = useState(60);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090b0e);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 8000);
    camera.position.set(340, 240, 340);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 80, 0);
    controlsRef.current = controls;

    // 3-Point Studio Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(280, 480, 320);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);
    dirLightRef.current = keyLight;

    const fillLight = new THREE.DirectionalLight(0x34d399, 0.65);
    fillLight.position.set(-320, 200, -180);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.8);
    rimLight.position.set(0, 240, -380);
    scene.add(rimLight);

    // Subtle Ground Grid
    const grid = new THREE.GridHelper(900, 36, 0x263244, 0x161c26);
    scene.add(grid);
    gridRef.current = grid;

    // Workcell Reach Envelope Ring
    const envGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(248, 250, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.25,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.5;
    envGroup.add(ringMesh);
    scene.add(envGroup);
    envelopeRef.current = envGroup;

    // Model Group & Skeleton Group
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    const skelGroup = new THREE.Group();
    skelGroup.visible = false;
    scene.add(skelGroup);
    skeletonGroupRef.current = skelGroup;

    // Load Robotic_Arm_Embedded.gltf
    const loader = new GLTFLoader();
    loader.load(
      '/models/Robotic_Arm_Embedded.gltf',
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scaleTarget = 340 / maxDim;
        model.scale.setScalar(scaleTarget);

        // Apply clean PBR anodized / matte industrial finish
        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (child.material) {
              const oldMat = child.material;
              child.material = new THREE.MeshStandardMaterial({
                color: oldMat.color ? oldMat.color.clone() : new THREE.Color(0x475569),
                metalness: 0.65,
                roughness: 0.35,
              });
            }
          }
        });

        modelGroup.add(model);

        // Build a true 6-DOF kinematic hierarchy using Object3D.attach()
        // because all links in Robotic_Arm_Embedded.gltf are flat siblings under the root.
        model.updateMatrixWorld(true);
        const byName = (n) => model.getObjectByName(n) || model.getObjectByName(n.replace(/ /g, '_'));
        const attachIf = (parent, child) => {
          if (parent && child && child !== parent) parent.attach(child);
        };

        const waistPivot = new THREE.Group();
        waistPivot.position.set(0.0408, 0.0931, 0.0929);
        model.add(waistPivot);

        const shoulderPivot = new THREE.Group();
        shoulderPivot.position.set(0.0437, 0.1263, 0.0888);
        model.add(shoulderPivot);

        const elbowPivot = new THREE.Group();
        elbowPivot.position.set(0.0328, 0.2506, 0.0738);
        model.add(elbowPivot);

        const wristPitchPivot = new THREE.Group();
        wristPitchPivot.position.set(0.1160, 0.2453, 0.0678);
        model.add(wristPitchPivot);

        const wristRollPivot = new THREE.Group();
        wristRollPivot.position.set(0.1414, 0.2581, 0.0745);
        model.add(wristRollPivot);

        model.updateMatrixWorld(true);

        // Attach links to their respective pivots in world space
        attachIf(waistPivot, byName('Waist'));
        attachIf(waistPivot, byName('Servo Motor MG996R009'));
        waistPivot.attach(shoulderPivot);

        attachIf(shoulderPivot, byName('Arm 003'));
        attachIf(shoulderPivot, byName('Servo Motor MG996R014'));
        shoulderPivot.attach(elbowPivot);

        attachIf(elbowPivot, byName('Arm 02 v3'));
        attachIf(elbowPivot, byName('Servo Motor Micro  9g006'));
        elbowPivot.attach(wristPitchPivot);

        attachIf(wristPitchPivot, byName('Arm 03'));
        attachIf(wristPitchPivot, byName('Servo Motor Micro  9g013'));
        wristPitchPivot.attach(wristRollPivot);

        attachIf(wristRollPivot, byName('Gripper Assembly'));

        const jaw1 = byName('Gripper 1');
        const jaw2 = byName('Gripper 002');
        robotJointsRef.current = {
          waist: waistPivot,
          shoulder: shoulderPivot,
          elbow: elbowPivot,
          wristPitch: wristPitchPivot,
          wristRoll: wristRollPivot,
          jaw1,
          jaw2,
          jaw1BasePos: jaw1 ? jaw1.position.clone() : null,
          jaw2BasePos: jaw2 ? jaw2.position.clone() : null,
        };

        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = scaledBox.getCenter(new THREE.Vector3());
        const newSize = scaledBox.getSize(new THREE.Vector3());
        const radius = Math.max(newSize.x, newSize.y, newSize.z) * 1.15;
        modelBoundsRef.current = { center, radius };
        controls.target.copy(center);
        camera.position.set(center.x + radius, center.y + radius * 0.55, center.z + radius);
        controls.update();
        setLoading(false);
      },
      undefined,
      (err) => {
        console.error('GLTF load error:', err);
        setLoading(false);
      }
    );

    let frames = 0;
    let lastFpsTime = performance.now();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
      frames += 1;
      const now = performance.now();
      if (now - lastFpsTime >= 1000) {
        setFps(Math.round((frames * 1000) / (now - lastFpsTime)));
        frames = 0;
        lastFpsTime = now;
      }
    };
    animate();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Sync CAD joints & FK Skeleton whenever joints or kinematics change
  useEffect(() => {
    if (!joints) return;
    const rj = robotJointsRef.current;
    if (rj.waist) rj.waist.rotation.y = THREE.MathUtils.degToRad((joints.waist ?? 90) - 90);
    if (rj.shoulder) rj.shoulder.rotation.z = THREE.MathUtils.degToRad(-((joints.shoulder ?? 90) - 90));
    if (rj.elbow) rj.elbow.rotation.z = THREE.MathUtils.degToRad(-((joints.elbow ?? 90) - 90));
    if (rj.wristPitch) rj.wristPitch.rotation.z = THREE.MathUtils.degToRad(-((joints.wrist_pitch ?? 90) - 90));
    if (rj.wristRoll) rj.wristRoll.rotation.x = THREE.MathUtils.degToRad((joints.wrist_roll ?? 90) - 90);
    // Keep gripper jaws aligned in their CAD orientation and slide smoothly open/close
    const gripOffset = ((45 - (joints.gripper ?? 45)) / 45) * 0.008;
    if (rj.jaw1 && rj.jaw1BasePos) rj.jaw1.position.x = rj.jaw1BasePos.x + gripOffset;
    if (rj.jaw2 && rj.jaw2BasePos) rj.jaw2.position.x = rj.jaw2BasePos.x - gripOffset;

    const skelGroup = skeletonGroupRef.current;
    if (skelGroup && kinematics?.skeleton_points) {
      skelGroup.clear();
      const pts = kinematics.skeleton_points.map(([x, y, z]) => new THREE.Vector3(x * 0.6, z * 0.6, y * 0.6));
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x34d399 });
      skelGroup.add(new THREE.Line(lineGeo, lineMat));

      pts.forEach((pt, idx) => {
        const isEE = idx === pts.length - 1;
        const sph = new THREE.Mesh(
          new THREE.SphereGeometry(isEE ? 8 : 5, 16, 16),
          new THREE.MeshStandardMaterial({
            color: isEE ? 0x22d3ee : 0x34d399,
            emissive: isEE ? 0x0e7490 : 0x065f46,
            metalness: 0.4,
            roughness: 0.3,
          })
        );
        sph.position.copy(pt);
        skelGroup.add(sph);
      });
    }
  }, [joints, kinematics]);

  useEffect(() => {
    if (modelGroupRef.current) modelGroupRef.current.visible = viewMode === 'cad';
    if (skeletonGroupRef.current) skeletonGroupRef.current.visible = viewMode === 'skeleton';
  }, [viewMode]);

  useEffect(() => {
    if (gridRef.current) gridRef.current.visible = showGrid;
  }, [showGrid]);

  useEffect(() => {
    if (envelopeRef.current) envelopeRef.current.visible = showEnvelope;
  }, [showEnvelope]);

  useEffect(() => {
    if (dirLightRef.current) dirLightRef.current.castShadow = showShadows;
  }, [showShadows]);

  const setCameraPreset = (preset) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const { center, radius } = modelBoundsRef.current;
    if (preset === 'iso' || preset === 'reset') {
      cam.position.set(center.x + radius, center.y + radius * 0.55, center.z + radius);
    } else if (preset === 'front') {
      cam.position.set(center.x, center.y + radius * 0.25, center.z + radius * 1.4);
    } else if (preset === 'top') {
      cam.position.set(center.x, center.y + radius * 1.7, center.z + 1);
    }
    ctrl.target.copy(center);
    ctrl.update();
  };

  const pose = kinematics?.pose_mm || { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
  const nearSingularity = kinematics?.near_singularity;

  return (
    <div className="relative bg-[#11141A] border border-[#1F242D] rounded-lg overflow-hidden flex flex-col h-full min-h-[470px]">
      {/* Single-Row Crisp Toolbar */}
      <div className="px-3 py-2 bg-[#0D1015]/95 border-b border-[#1F242D] flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setViewMode('cad')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
              viewMode === 'cad'
                ? 'bg-[#15221E] text-[#34D399] border border-[#34D399]/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D CAD Model</span>
          </button>
          <button
            onClick={() => setViewMode('skeleton')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
              viewMode === 'skeleton'
                ? 'bg-[#15221E] text-[#34D399] border border-[#34D399]/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>FK Skeleton</span>
          </button>

          <div className="h-4 w-px bg-[#1F242D] mx-1" />

          {['Iso', 'Front', 'Top'].map((p) => (
            <button
              key={p}
              onClick={() => setCameraPreset(p.toLowerCase())}
              className="px-2 py-1 rounded text-[11px] font-mono-num text-slate-300 hover:bg-[#1A1F29] whitespace-nowrap"
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => setCameraPreset('reset')}
            className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono-num text-slate-300 hover:bg-[#1A1F29] whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono-num shrink-0 whitespace-nowrap">
          <span className="text-slate-400">
            FPS: <span className="text-slate-200">{fps}</span>
          </span>
          <span className={nearSingularity ? 'text-amber-400' : 'text-[#34D399]'}>
            FK: {nearSingularity ? 'SINGULARITY' : 'NOMINAL'}
          </span>
          <span className="text-slate-400">
            LATENCY: <span className="text-slate-200">{latencyMs ?? 0}ms</span>
          </span>
        </div>
      </div>

      {/* Three.js Canvas */}
      <div ref={mountRef} className="flex-1 w-full min-h-[380px] relative" />

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090B0E]/80 pointer-events-none">
          <div className="text-xs font-mono-num tracking-widest text-[#34D399]">
            LOADING 6-DOF CAD MODEL...
          </div>
        </div>
      )}

      {/* Bottom-Left World Pose Overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 bg-[#090B0E]/90 border border-[#1F242D] rounded-md px-3 py-2 font-mono-num text-[11px]">
        <div className="flex items-center justify-between gap-4 mb-1">
          <span className="text-slate-400 text-[10px]">TCP POSE (WORLD)</span>
          <span className="text-[#34D399] text-[10px]">VALID SOLUTION</span>
        </div>
        <div className="text-slate-200 space-x-3">
          <span>X: {pose.x.toFixed(1)} mm</span>
          <span>Y: {pose.y.toFixed(1)} mm</span>
          <span>Z: {pose.z.toFixed(1)} mm</span>
        </div>
        <div className="text-slate-400 text-[10px] space-x-3 mt-0.5">
          <span>Rx: {pose.rx.toFixed(2)} rad</span>
          <span>Ry: {pose.ry.toFixed(2)} rad</span>
          <span>Rz: {pose.rz.toFixed(2)} rad</span>
        </div>
      </div>

      {/* Bottom-Right Viewport Toggles */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-[#090B0E]/90 border border-[#1F242D] rounded-md p-1">
        <button
          onClick={() => setShowGrid((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono-num ${
            showGrid ? 'text-[#34D399] bg-[#15221E]' : 'text-slate-400'
          }`}
        >
          <Grid3X3 className="w-3 h-3" />
          <span>Grid</span>
        </button>
        <button
          onClick={() => setShowShadows((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono-num ${
            showShadows ? 'text-[#34D399] bg-[#15221E]' : 'text-slate-400'
          }`}
        >
          <Sun className="w-3 h-3" />
          <span>Shadows</span>
        </button>
        <button
          onClick={() => setShowEnvelope((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono-num ${
            showEnvelope ? 'text-[#34D399] bg-[#15221E]' : 'text-slate-400'
          }`}
        >
          <CircleDot className="w-3 h-3" />
          <span>Envelope</span>
        </button>
        <button
          onClick={() => mountRef.current?.requestFullscreen?.()}
          title="Fullscreen"
          className="px-1.5 py-1 rounded text-slate-400 hover:text-slate-200"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
