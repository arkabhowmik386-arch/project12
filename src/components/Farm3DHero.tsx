import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Farm3DHeroProps {
  onSelectBatch?: (batchId: string) => void;
}

interface HotspotInfo {
  title: string;
  tag: string;
  tagColor: string;
  description: string;
  metricLabel: string;
  metricValue: string;
  coordinates: string;
  batchId?: string;
}

export const Farm3DHero: React.FC<Farm3DHeroProps> = ({ onSelectBatch }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeHotspot, setActiveHotspot] = useState<HotspotInfo | null>(null);
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [cameraMode, setCameraMode] = useState<'drone' | 'turmeric' | 'overview'>('overview');

  useEffect(() => {
    if (!containerRef.current) return;

    // Check WebGL availability
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setWebGLSupported(false);
        return;
      }
    } catch {
      setWebGLSupported(false);
      return;
    }

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdcece4); // Pale soft mint-grey sky
    scene.fog = new THREE.FogExp2(0xdcece4, 0.025);

    // Camera
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(10, 8, 14);
    camera.lookAt(0, 1.2, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xfff7ea, 1.4); // Warm morning sunlight ambient
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfffaed, 2.2);
    sunLight.position.set(12, 18, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 40;
    sunLight.shadow.camera.left = -12;
    sunLight.shadow.camera.right = 12;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -12;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0xeaf3ec, 0x8b6546, 0.8);
    scene.add(hemiLight);

    // Interactable Objects Map for Raycasting
    const interactables: { mesh: THREE.Object3D; info: HotspotInfo }[] = [];

    // --- 1. Agricultural Ground & Terraces ---
    const groundGroup = new THREE.Group();

    // Main soil terrain base
    const terrainGeo = new THREE.CylinderGeometry(8.5, 9.2, 1.5, 36);
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x5a4232, // rich terracotta brown soil
      roughness: 0.9,
      metalness: 0.05,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.position.y = -0.75;
    terrain.receiveShadow = true;
    groundGroup.add(terrain);

    // Top lush green grass / crop bed plateau
    const topGrassGeo = new THREE.CylinderGeometry(8.4, 8.5, 0.2, 36);
    const topGrassMat = new THREE.MeshStandardMaterial({
      color: 0x476a46, // deep organic green
      roughness: 0.8,
    });
    const topGrass = new THREE.Mesh(topGrassGeo, topGrassMat);
    topGrass.position.y = 0.05;
    topGrass.receiveShadow = true;
    groundGroup.add(topGrass);

    // Raised Soil Furrows (Crop Beds)
    const furrowMat = new THREE.MeshStandardMaterial({
      color: 0x483326,
      roughness: 0.95,
    });
    for (let i = -3; i <= 3; i++) {
      const furrowGeo = new THREE.BoxGeometry(9.5, 0.25, 0.65);
      const furrow = new THREE.Mesh(furrowGeo, furrowMat);
      furrow.position.set(0, 0.2, i * 1.25);
      furrow.rotation.y = 0.15;
      furrow.receiveShadow = true;
      furrow.castShadow = true;
      groundGroup.add(furrow);
    }

    scene.add(groundGroup);

    // --- 2. Turmeric & Ginger Plants in Rows ---
    const cropGroup = new THREE.Group();
    const leafGeo = new THREE.ConeGeometry(0.3, 0.9, 4);
    leafGeo.rotateX(Math.PI / 4);

    const turmericLeafMat = new THREE.MeshStandardMaterial({
      color: 0x3e7b46,
      roughness: 0.5,
      metalness: 0.1,
    });
    const gingerLeafMat = new THREE.MeshStandardMaterial({
      color: 0x2e663a,
      roughness: 0.6,
    });

    // Create clusters of turmeric plants along rows
    for (let r = -2; r <= 2; r++) {
      const zPos = r * 1.25 + 0.1;
      const isTurmeric = r >= 0;
      const mat = isTurmeric ? turmericLeafMat : gingerLeafMat;

      for (let c = -4; c <= 4; c++) {
        if (Math.abs(c * 1.0) > 4.2) continue;
        const plant = new THREE.Group();
        const numLeaves = isTurmeric ? 5 : 7;

        for (let l = 0; l < numLeaves; l++) {
          const leaf = new THREE.Mesh(leafGeo, mat);
          leaf.scale.set(0.7, 0.8 + Math.random() * 0.4, 0.5);
          leaf.rotation.y = (l / numLeaves) * Math.PI * 2 + Math.random() * 0.2;
          leaf.rotation.z = 0.35 + Math.random() * 0.2;
          leaf.position.y = 0.2;
          leaf.castShadow = true;
          plant.add(leaf);
        }

        // Add golden turmeric flower spike to select plants
        if (isTurmeric && Math.random() > 0.6) {
          const flowerGeo = new THREE.ConeGeometry(0.12, 0.5, 6);
          const flowerMat = new THREE.MeshStandardMaterial({
            color: 0xe9a15b, // warm turmeric yellow/orange
            emissive: 0x8a5211,
            emissiveIntensity: 0.2,
          });
          const flower = new THREE.Mesh(flowerGeo, flowerMat);
          flower.position.y = 0.7;
          plant.add(flower);
        }

        plant.position.set(c * 0.95 + (Math.random() - 0.5) * 0.2, 0.25, zPos);
        plant.rotation.y = 0.15;
        cropGroup.add(plant);
      }
    }
    scene.add(cropGroup);

    // Register Crop Hotspot (Haldi Lot #612)
    const cropHotspotMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.2, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    cropHotspotMesh.position.set(1.5, 0.6, 1.2);
    scene.add(cropHotspotMesh);
    interactables.push({
      mesh: cropHotspotMesh,
      info: {
        title: 'Kandhamal Haldi Lot #612',
        tag: 'Verified Clean',
        tagColor: 'bg-secondary-fixed text-on-secondary-fixed',
        description: 'GI Certified Organic Turmeric. Pre-Harvest Interval (PHI) fully satisfied. Zero chemical residues detected.',
        metricLabel: 'PHI Safety Margin:',
        metricValue: '14 Days Clean (Safe)',
        coordinates: '20.14° N, 84.14° E (Alt: 915m)',
        batchId: 'OD-KND-2025-084'
      }
    });

    // --- 3. Traditional Woven Harvest Basket with Turmeric Rhizomes ---
    const basketGroup = new THREE.Group();
    // Basket bowl
    const basketGeo = new THREE.CylinderGeometry(0.7, 0.45, 0.5, 16, 1, true);
    const basketMat = new THREE.MeshStandardMaterial({
      color: 0xb58450, // woven bamboo / sal leaf
      roughness: 0.9,
    });
    const basket = new THREE.Mesh(basketGeo, basketMat);
    basket.castShadow = true;
    basket.position.y = 0.25;
    basketGroup.add(basket);

    // Golden Turmeric Rhizomes in basket
    const rhizomeMat = new THREE.MeshStandardMaterial({
      color: 0xe09b3d, // raw turmeric rhizome gold
      roughness: 0.6,
      metalness: 0.1,
    });
    for (let k = 0; k < 12; k++) {
      const rhizomeGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.45, 7);
      const rhizome = new THREE.Mesh(rhizomeGeo, rhizomeMat);
      rhizome.position.set(
        (Math.random() - 0.5) * 0.7,
        0.35 + Math.random() * 0.15,
        (Math.random() - 0.5) * 0.7
      );
      rhizome.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      rhizome.castShadow = true;
      basketGroup.add(rhizome);
    }
    basketGroup.position.set(-2.8, 0.2, 2.4);
    scene.add(basketGroup);

    // Register Basket Hotspot
    const basketHotspotMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    basketHotspotMesh.position.copy(basketGroup.position);
    scene.add(basketHotspotMesh);
    interactables.push({
      mesh: basketHotspotMesh,
      info: {
        title: 'Freshly Harvested Curcuma Rhizomes',
        tag: 'Super-Grade AAA',
        tagColor: 'bg-primary-container text-on-primary',
        description: 'Daringbadi Highland single-origin harvest lot. Direct cold-chain packaging in nitrogen barrier liners.',
        metricLabel: 'Curcumin Active Potency:',
        metricValue: '5.82% w/w (EU Benchmark: >4.5%)',
        coordinates: 'Harvested Lot OD-KND-084',
        batchId: 'OD-KND-2025-084'
      }
    });

    // --- 4. High-Tech Agricultural Audit Drone ---
    const droneGroup = new THREE.Group();
    // Central chassis
    const chassisGeo = new THREE.BoxGeometry(0.6, 0.18, 0.45);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x176b5b, // AgriTrace teal
      metalness: 0.6,
      roughness: 0.3,
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.castShadow = true;
    droneGroup.add(chassis);

    // 4 Carbon Fiber Rotor Arms & Propeller Discs
    const armMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.2 });
    const propMat = new THREE.MeshBasicMaterial({ color: 0x9ce9d4, transparent: true, opacity: 0.55 });
    const propMeshes: THREE.Mesh[] = [];

    const armCoords = [
      [0.45, 0.45],
      [-0.45, 0.45],
      [0.45, -0.45],
      [-0.45, -0.45],
    ];

    armCoords.forEach(([x, z]) => {
      const armGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.5);
      const arm = new THREE.Mesh(armGeo, armMat);
      arm.position.set(x * 0.6, 0.02, z * 0.6);
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = Math.atan2(z, x);
      droneGroup.add(arm);

      // Motor Pod
      const podGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10);
      const pod = new THREE.Mesh(podGeo, armMat);
      pod.position.set(x, 0.08, z);
      droneGroup.add(pod);

      // Propeller Disc (Rotating)
      const propGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.01, 16);
      const prop = new THREE.Mesh(propGeo, propMat);
      prop.position.set(x, 0.15, z);
      droneGroup.add(prop);
      propMeshes.push(prop);
    });

    // Drone Downward Sensor & LiDAR Scanning Cone
    const sensorGeo = new THREE.SphereGeometry(0.12, 12, 12);
    const sensorMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.1 });
    const sensor = new THREE.Mesh(sensorGeo, sensorMat);
    sensor.position.set(0, -0.1, 0.1);
    droneGroup.add(sensor);

    // Semi-transparent Downward LiDAR Scanner Cone
    const lidarGeo = new THREE.ConeGeometry(1.6, 2.6, 16, 1, true);
    const lidarMat = new THREE.MeshBasicMaterial({
      color: 0x00ffcc,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    });
    const lidarCone = new THREE.Mesh(lidarGeo, lidarMat);
    lidarCone.position.set(0, -1.3, 0);
    droneGroup.add(lidarCone);

    // Drone Beacon LED
    const beaconLight = new THREE.PointLight(0xe9a15b, 1.2, 4);
    beaconLight.position.set(0, 0.15, 0);
    droneGroup.add(beaconLight);

    droneGroup.position.set(0, 3.2, 0);
    scene.add(droneGroup);

    // Register Drone Hotspot
    const droneHotspotMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    droneHotspotMesh.position.copy(droneGroup.position);
    scene.add(droneHotspotMesh);
    interactables.push({
      mesh: droneHotspotMesh,
      info: {
        title: 'Geofenced Drone LiDAR Audit',
        tag: 'Live Multispectral Scan',
        tagColor: 'bg-tertiary-fixed text-on-tertiary-fixed',
        description: 'ORSAC-linked automated drone survey measuring NDVI vegetative biomass, canopy water index, and verified 100m organic buffers.',
        metricLabel: 'Telemetry Status:',
        metricValue: 'NDVI 0.78 (Optimal Vigor)',
        coordinates: 'Flight Corridor: Kandhamal High-Altitude Sector'
      }
    });

    // --- 5. Interactive Raycaster & Mouse Orbit Controls ---
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let spherical = { radius: 17, theta: 0.7, phi: 1.1 };

    const updateCameraFromSpherical = () => {
      camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
      camera.position.y = spherical.radius * Math.cos(spherical.phi);
      camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
      camera.lookAt(0, 1.0, 0);
    };
    updateCameraFromSpherical();

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const deltaX = e.clientX - previousMousePosition.x;
        const deltaY = e.clientY - previousMousePosition.y;

        spherical.theta -= deltaX * 0.008;
        spherical.phi -= deltaY * 0.008;
        spherical.phi = Math.max(0.3, Math.min(Math.PI / 2 - 0.05, spherical.phi)); // don't go below ground

        updateCameraFromSpherical();
        previousMousePosition = { x: e.clientX, y: e.clientY };
      }

      // Check hover
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactables.map(i => i.mesh));
      renderer.domElement.style.cursor = intersects.length > 0 ? 'pointer' : (isDragging ? 'grabbing' : 'grab');
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactables.map(i => i.mesh));
      if (intersects.length > 0) {
        const hit = interactables.find(i => i.mesh === intersects[0].object);
        if (hit) {
          setActiveHotspot(hit.info);
        }
      }
    };

    // Touch Support
    let previousTouchPosition = { x: 0, y: 0 };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        previousTouchPosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const deltaX = e.touches[0].clientX - previousTouchPosition.x;
        const deltaY = e.touches[0].clientY - previousTouchPosition.y;

        spherical.theta -= deltaX * 0.008;
        spherical.phi -= deltaY * 0.008;
        spherical.phi = Math.max(0.3, Math.min(Math.PI / 2 - 0.05, spherical.phi));
        updateCameraFromSpherical();

        previousTouchPosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    dom.addEventListener('click', onClick);
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // --- Animation Loop ---
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Spin propellers
      propMeshes.forEach(prop => {
        prop.rotation.y += 0.45;
      });

      // Drone flight movement pattern (gentle figure-8 patrol + bobbing)
      const droneX = Math.sin(t * 0.7) * 2.2;
      const droneZ = Math.cos(t * 0.5) * 1.8;
      const droneY = 3.2 + Math.sin(t * 1.5) * 0.25;
      droneGroup.position.set(droneX, droneY, droneZ);
      droneHotspotMesh.position.set(droneX, droneY, droneZ);

      // Drone bank angle towards movement direction
      droneGroup.rotation.z = -Math.cos(t * 0.7) * 0.15;
      droneGroup.rotation.x = Math.sin(t * 0.5) * 0.12;

      // Pulse LiDAR cone
      lidarMat.opacity = 0.08 + Math.sin(t * 3.0) * 0.06;

      // Slow ambient terrain rotation when idle
      if (!isDragging) {
        spherical.theta += 0.001;
        updateCameraFromSpherical();
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      dom.removeEventListener('mousedown', onMouseDown);
      dom.removeEventListener('click', onClick);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const triggerInspect = (type: 'turmeric' | 'drone' | 'basket') => {
    setCameraMode(type === 'drone' ? 'drone' : 'turmeric');
    if (type === 'turmeric') {
      setActiveHotspot({
        title: 'Kandhamal Haldi Lot #612',
        tag: 'Verified Clean',
        tagColor: 'bg-secondary-fixed text-on-secondary-fixed',
        description: 'Pre-Harvest Interval (PHI) validated. Zero azoxystrobin spray recorded in last 38 days. Organic certified by NPOP.',
        metricLabel: 'PHI Safety Margin:',
        metricValue: '14 Days Clean (Safe)',
        coordinates: 'Kandhamal High-Altitude Belt • 20.14° N, 84.14° E',
        batchId: 'OD-KND-2025-084'
      });
    } else if (type === 'drone') {
      setActiveHotspot({
        title: 'Drone Multispectral Audit',
        tag: 'Telemetry Live',
        tagColor: 'bg-tertiary-fixed text-on-tertiary-fixed',
        description: 'ORSAC-linked drone survey actively measuring NDVI vegetative biomass and verifying 100m organic buffers.',
        metricLabel: 'Telemetry Status:',
        metricValue: 'NDVI 0.78 (Optimal Vigor)',
        coordinates: 'Sentinel-2 Spatial Corridor OD-612'
      });
    } else {
      setActiveHotspot({
        title: 'Freshly Harvested Curcuma Rhizomes',
        tag: 'Super-Grade AAA',
        tagColor: 'bg-primary-container text-on-primary',
        description: 'Daringbadi Highland single-origin harvest lot. Direct cold-chain packaging in nitrogen barrier liners.',
        metricLabel: 'Curcumin Active Potency:',
        metricValue: '5.82% w/w (EU Benchmark: >4.5%)',
        coordinates: 'Harvested Lot OD-KND-084',
        batchId: 'OD-KND-2025-084'
      });
    }
  };

  return (
    <div className="relative w-full h-[520px] md:h-[620px] rounded-3xl overflow-hidden shadow-xl bg-surface-container-low">
      {/* 3D Canvas or 2D Fallback */}
      {webGLSupported ? (
        <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-surface-container text-center">
          <div className="w-20 h-20 rounded-full bg-primary-container text-on-primary flex items-center justify-center mb-4">
            <span className="material-symbols-outlined text-[42px]">agriculture</span>
          </div>
          <h3 className="font-headline font-bold text-xl text-primary mb-2">
            3D Agricultural Digital Twin
          </h3>
          <p className="font-body text-xs text-on-surface-variant max-w-sm mb-4">
            Your browser is running in 2D compatibility mode. All interactive audit checkpoints and crop passports remain fully functional.
          </p>
          <button
            onClick={() => triggerInspect('turmeric')}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
          >
            Inspect Kandhamal Haldi Lot #612
          </button>
        </div>
      )}

      {/* Top Floating Overlay: Live Geofenced Corridor Telemetry */}
      <div className="absolute top-4 left-4 right-4 sm:right-auto flex flex-col gap-2 pointer-events-none z-10">
        <div className="bg-surface-container-lowest/90 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-md pointer-events-auto flex items-center gap-3 max-w-sm border border-outline-variant/30">
          <span className="material-symbols-outlined text-secondary text-[22px]">sensors</span>
          <div className="flex flex-col">
            <span className="font-label text-[10px] uppercase tracking-wider text-secondary font-bold">
              Active Geofenced Corridor
            </span>
            <span className="font-body text-xs text-primary font-bold">
              Kandhamal High-Altitude Belt • 20.14° N, 84.14° E
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Floating Interactive Action Buttons */}
      <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pointer-events-none z-10">
        <div className="bg-surface-container-lowest/90 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-lg pointer-events-auto flex items-center gap-3 border border-outline-variant/30">
          <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
          <div className="text-left">
            <div className="font-label text-xs text-primary font-bold">
              Interactive 3D Farm Twin
            </div>
            <div className="font-body text-[11px] text-on-surface-variant">
              Drag to orbit • Click objects or presets below
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          <button
            onClick={() => triggerInspect('turmeric')}
            className="px-3 py-1.5 rounded-xl bg-surface-container-lowest/90 hover:bg-primary hover:text-on-primary text-primary transition-all text-xs font-bold shadow-sm flex items-center gap-1.5 border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[15px]">eco</span>
            <span>Haldi Lot #612</span>
          </button>
          <button
            onClick={() => triggerInspect('drone')}
            className="px-3 py-1.5 rounded-xl bg-surface-container-lowest/90 hover:bg-primary hover:text-on-primary text-primary transition-all text-xs font-bold shadow-sm flex items-center gap-1.5 border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[15px]">toys</span>
            <span>Drone Audit</span>
          </button>
          <button
            onClick={() => triggerInspect('basket')}
            className="px-3 py-1.5 rounded-xl bg-surface-container-lowest/90 hover:bg-primary hover:text-on-primary text-primary transition-all text-xs font-bold shadow-sm flex items-center gap-1.5 border border-outline-variant/30"
          >
            <span className="material-symbols-outlined text-[15px]">shopping_basket</span>
            <span>Harvest Basket</span>
          </button>
        </div>
      </div>

      {/* Dynamic Popover Inspection Panel */}
      {activeHotspot && (
        <div className="absolute top-16 right-4 max-w-sm w-full bg-surface-container-lowest p-5 rounded-3xl shadow-2xl transition-all z-20 border border-outline-variant/40 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-start justify-between mb-2">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${activeHotspot.tagColor}`}>
              {activeHotspot.tag}
            </span>
            <button
              onClick={() => setActiveHotspot(null)}
              className="text-on-surface-variant hover:text-primary p-1 rounded-full hover:bg-surface-container transition-colors"
              aria-label="Close Inspection Modal"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          <h4 className="font-headline font-bold text-base text-primary mb-1">
            {activeHotspot.title}
          </h4>
          <p className="font-body text-xs text-on-surface-variant mb-3 leading-relaxed">
            {activeHotspot.description}
          </p>

          <div className="bg-surface-container-low rounded-xl p-3 mb-3 flex items-center justify-between">
            <span className="font-label text-[11px] text-on-surface-variant font-medium">
              {activeHotspot.metricLabel}
            </span>
            <span className="font-label text-xs text-primary font-bold">
              {activeHotspot.metricValue}
            </span>
          </div>

          <div className="text-[10px] text-outline font-mono mb-4 flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px]">pin_drop</span>
            <span>{activeHotspot.coordinates}</span>
          </div>

          {activeHotspot.batchId && onSelectBatch && (
            <button
              onClick={() => onSelectBatch(activeHotspot.batchId!)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-sm hover:bg-primary-container transition-all"
            >
              <span>View Full QR Passport</span>
              <span className="material-symbols-outlined text-[15px]">open_in_new</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
