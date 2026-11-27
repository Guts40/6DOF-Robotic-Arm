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

        robotJointsRef.current = {
          base:
            model.getObjectByName('Base') ||
            model.getObjectByName('Bone_Base') ||
            model.getObjectByName('Waist') ||
            model,
          shoulder:
            model.getObjectByName('Shoulder') ||
            model.getObjectByName('Link1_Shoulder') ||
            model.getObjectByName('Arm 01') ||
            model.getObjectByName('Arm 003'),
          elbow:
            model.getObjectByName('Elbow') ||
            model.getObjectByName('Link2_Elbow') ||
            model.getObjectByName('Arm 002') ||
            model.getObjectByName('Arm 01'),
          wrist:
            model.getObjectByName('Wrist') ||
            model.getObjectByName('Link3_Wrist') ||
            model.getObjectByName('Arm 03') ||
            model.getObjectByName('Arm 02 v3'),
          gripper:
            model.getObjectByName('Gripper') ||
            model.getObjectByName('Link4_Gripper') ||
            model.getObjectByName('Gripper Assembly'),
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
    if (rj.base) rj.base.rotation.y = THREE.MathUtils.degToRad((joints.waist ?? 90) - 90);
    if (rj.shoulder) rj.shoulder.rotation.x = THREE.MathUtils.degToRad((joints.shoulder ?? 90) - 90);
    if (rj.elbow) rj.elbow.rotation.x = THREE.MathUtils.degToRad((joints.elbow ?? 90) - 90);
    if (rj.wrist) rj.wrist.rotation.x = THREE.MathUtils.degToRad((joints.wrist_pitch ?? 90) - 90);
    if (rj.gripper) rj.gripper.rotation.z = THREE.MathUtils.degToRad(((joints.gripper ?? 45) / 90) * 45);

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

        <div className="flex items-center gap-3 text-[11px] font-mono-num shrink-0 whitespace-nowrap">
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
