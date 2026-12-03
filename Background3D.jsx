import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Floating glossy 3D shapes + particle field with mouse parallax.
export default function Background3D() {
  const mount = useRef(null);

  useEffect(() => {
    const el = mount.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, el.clientWidth / el.clientHeight, 0.1, 100);
    camera.position.z = 14;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const l1 = new THREE.PointLight(0x38bdf8, 120, 60);
    l1.position.set(10, 8, 10);
    const l2 = new THREE.PointLight(0xec4899, 120, 60);
    l2.position.set(-10, -8, 8);
    scene.add(l1, l2);

    const geos = [
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.TorusKnotGeometry(0.7, 0.25, 100, 16),
      new THREE.OctahedronGeometry(1, 0),
      new THREE.TorusGeometry(0.8, 0.3, 16, 40),
      new THREE.BoxGeometry(1.3, 1.3, 1.3),
    ];
    const colors = [0x38bdf8, 0xec4899, 0x8b5cf6, 0x10b981, 0xf59e0b];
    const meshes = [];
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        metalness: 0.55,
        roughness: 0.25,
        wireframe: i % 4 === 0,
      });
      const m = new THREE.Mesh(geos[i % geos.length], mat);
      m.position.set((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 18, -10 + Math.random() * 11);
      const s = 0.5 + Math.random() * 1.1;
      m.scale.setScalar(s);
      m.userData = {
        spin: new THREE.Vector3(Math.random() * 0.01, Math.random() * 0.01, Math.random() * 0.006),
        phase: Math.random() * Math.PI * 2,
        baseY: m.position.y,
      };
      scene.add(m);
      meshes.push(m);
    }

    const N = 700;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 50;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.06, color: 0xffffff, transparent: true, opacity: 0.6 }));
    scene.add(points);

    const mouse = { x: 0, y: 0 };
    const onMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onResize = () => {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('resize', onResize);

    let raf;
    const clock = new THREE.Clock();
    const tick = () => {
      const t = clock.getElapsedTime();
      meshes.forEach((m) => {
        m.rotation.x += m.userData.spin.x;
        m.rotation.y += m.userData.spin.y;
        m.rotation.z += m.userData.spin.z;
        m.position.y = m.userData.baseY + Math.sin(t * 0.6 + m.userData.phase) * 0.7;
      });
      points.rotation.y = t * 0.02;
      camera.position.x += (mouse.x * 2 - camera.position.x) * 0.04;
      camera.position.y += (-mouse.y * 1.2 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', onResize);
      geos.forEach((g) => g.dispose());
      meshes.forEach((m) => m.material.dispose());
      pg.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  return <div className="bg3d" ref={mount} />;
}
