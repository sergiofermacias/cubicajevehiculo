import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SimulatorResult } from '../../types';

// ─────────────────────────────────────────────────────────────────────────────
// MinimalOrbitControls — sin dependencia de three/examples/jsm
// ─────────────────────────────────────────────────────────────────────────────
class MinimalOrbitControls {
  private camera: THREE.PerspectiveCamera;
  private domElement: HTMLElement;
  target: THREE.Vector3 = new THREE.Vector3();
  enableDamping = true;
  dampingFactor = 0.07;

  private spherical = new THREE.Spherical();
  private sphericalDelta = new THREE.Spherical();
  private scale = 1;
  private panOffset = new THREE.Vector3();

  private rotateStart = new THREE.Vector2();
  private rotateEnd = new THREE.Vector2();
  private rotateDelta = new THREE.Vector2();
  private panStart = new THREE.Vector2();
  private panEnd = new THREE.Vector2();
  private panDelta = new THREE.Vector2();

  private isRotating = false;
  private isPanning = false;

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.domElement.addEventListener('mousedown', this.onMouseDown);
    this.domElement.addEventListener('mousemove', this.onMouseMove);
    this.domElement.addEventListener('mouseup', this.onMouseUp);
    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    this.domElement.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private onMouseDown = (e: MouseEvent) => {
    if (e.button === 0) { this.isRotating = true; this.rotateStart.set(e.clientX, e.clientY); }
    else if (e.button === 2) { this.isPanning = true; this.panStart.set(e.clientX, e.clientY); }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.isRotating) {
      this.rotateEnd.set(e.clientX, e.clientY);
      this.rotateDelta.subVectors(this.rotateEnd, this.rotateStart).multiplyScalar(0.005);
      this.sphericalDelta.theta -= this.rotateDelta.x;
      this.sphericalDelta.phi   -= this.rotateDelta.y;
      this.rotateStart.copy(this.rotateEnd);
    } else if (this.isPanning) {
      this.panEnd.set(e.clientX, e.clientY);
      this.panDelta.subVectors(this.panEnd, this.panStart).multiplyScalar(0.8);
      this._pan(this.panDelta.x, this.panDelta.y);
      this.panStart.copy(this.panEnd);
    }
  };

  private onMouseUp = () => { this.isRotating = false; this.isPanning = false; };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.scale *= e.deltaY > 0 ? 1.12 : 1 / 1.12;
    this.scale = Math.max(0.1, Math.min(10, this.scale));
  };

  private _pan(dx: number, dy: number) {
    const offset = new THREE.Vector3().copy(this.camera.position).sub(this.target);
    const tDist = offset.length() * 0.001;
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
    const up    = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1);
    this.panOffset.addScaledVector(right, -dx * tDist).addScaledVector(up, dy * tDist);
  }

  update() {
    const offset = new THREE.Vector3().copy(this.camera.position).sub(this.target);
    this.spherical.setFromVector3(offset);

    const df = this.enableDamping ? this.dampingFactor : 1;
    this.spherical.theta  += this.sphericalDelta.theta * df;
    this.spherical.phi    += this.sphericalDelta.phi   * df;
    this.spherical.phi     = Math.max(0.05, Math.min(Math.PI * 0.9, this.spherical.phi));
    this.spherical.radius *= this.enableDamping ? (1 + (this.scale - 1) * df) : this.scale;
    this.spherical.radius  = Math.max(10, Math.min(200000, this.spherical.radius));

    this.target.addScaledVector(this.panOffset, df);
    offset.setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(offset);
    this.camera.lookAt(this.target);

    if (this.enableDamping) {
      this.sphericalDelta.theta *= (1 - df);
      this.sphericalDelta.phi   *= (1 - df);
      this.scale                 = 1 + (this.scale - 1) * (1 - df);
      this.panOffset.multiplyScalar(1 - df);
    } else {
      this.sphericalDelta.set(0, 0, 0);
      this.scale = 1;
      this.panOffset.set(0, 0, 0);
    }
  }

  dispose() {
    this.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.domElement.removeEventListener('mousemove', this.onMouseMove);
    this.domElement.removeEventListener('mouseup', this.onMouseUp);
    this.domElement.removeEventListener('wheel', this.onWheel);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers de construcción de escena
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Crea una caja sólida sin transparencia ni z-fighting.
 *
 * Problema original: usar transparent=true + opacity<1 en cajas adyacentes
 * genera artefactos visuales que PARECEN huecos entre cajas que en realidad
 * están perfectamente adosadas. El orden de composición de transparencias en
 * WebGL no garantiza visibilidad correcta de superficies adyacentes.
 *
 * Solución:
 *   - Cara visible: MeshPhongMaterial opaco (opacity=1, no transparent).
 *   - Aristas: LineSegments con polygonOffsetFactor para evitar z-fighting.
 *   - Sin depthWrite=false: las cajas se escriben correctamente en el z-buffer.
 */
function buildProductBox(box: {
  x: number; y: number; z: number;
  w: number; h: number; d: number;
  color: string;
}, scene: THREE.Scene): void {
  const hexColor = parseInt(box.color.replace('#', ''), 16);

  // Reducción de 0.15 cm por cara para crear separación visual explícita entre
  // cajas adyacentes — sin esta reducción, caras coplanares producen z-fighting.
  const GAP = 0.3;
  const gw = Math.max(box.w - GAP, box.w * 0.98);
  const gh = Math.max(box.h - GAP, box.h * 0.98);
  const gd = Math.max(box.d - GAP, box.d * 0.98);

  const geo = new THREE.BoxGeometry(gw, gh, gd);

  // Material opaco → sin artefactos de transparencia
  const mat = new THREE.MeshPhongMaterial({
    color: hexColor,
    shininess: 35,
    specular: new THREE.Color(0x333333),
    // Sin transparent ni opacity para evitar z-order bugs
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(
    box.x + box.w / 2,
    box.y + box.h / 2,
    box.z + box.d / 2,
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Aristas — polygonOffset las empuja hacia la cámara para evitar z-fighting
  const edgeGeo = new THREE.EdgesGeometry(geo, 1); // threshold 1° = sin diagonales internas
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x000000,
    opacity: 0.55,
    transparent: true,
    // polygonOffset no aplica a LineBasicMaterial, pero al ser líneas
    // se resuelve el z-fighting usando renderOrder superior
  });
  const lines = new THREE.LineSegments(edgeGeo, edgeMat);
  lines.position.copy(mesh.position);
  lines.renderOrder = 1; // renderizar aristas después de caras
  scene.add(lines);
}

function buildVehicleFrame(VW: number, VH: number, VD: number, scene: THREE.Scene) {
  const cx = VW / 2, cy = VH / 2, cz = VD / 2;

  // Interior semi-transparente (solo cara trasera para dar sensación de volumen)
  const vGeo = new THREE.BoxGeometry(VW, VH, VD);
  const vMat = new THREE.MeshBasicMaterial({
    color: 0x1a3a6e,
    transparent: true,
    opacity: 0.06,
    side: THREE.BackSide,
    depthWrite: false,   // no contamine el z-buffer → las cajas se ven correctamente
  });
  const vMesh = new THREE.Mesh(vGeo, vMat);
  vMesh.position.set(cx, cy, cz);
  vMesh.renderOrder = 0;
  scene.add(vMesh);

  // Aristas del contenedor
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x3b82f6,
    opacity: 0.7,
    transparent: true,
  });
  const edgeLines = new THREE.LineSegments(new THREE.EdgesGeometry(vGeo), edgeMat);
  edgeLines.position.set(cx, cy, cz);
  edgeLines.renderOrder = 2;
  scene.add(edgeLines);

  // Puntos de esquina en el suelo
  const dotMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
  [[0, 0], [VW, 0], [0, VD], [VW, VD]].forEach(([x, z]) => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(Math.max(VW, VD) * 0.008, 8, 8), dotMat);
    dot.position.set(x, 0, z);
    scene.add(dot);
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Componente React
// ─────────────────────────────────────────────────────────────────────────────

interface Props {
  result: SimulatorResult;
}

export const Viewer3D: React.FC<Props> = ({ result }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<MinimalOrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const W = el.clientWidth || 800;
    const H = 520;
    const { vehicle_width: VW, vehicle_height: VH, vehicle_depth: VD } = result;
    const cx = VW / 2, cy = VH / 2, cz = VD / 2;

    // ── Escena ───────────────────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0e1a);

    // ── Luces ────────────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.65));

    const sun = new THREE.DirectionalLight(0xffffff, 0.75);
    sun.position.set(cx + VW * 2, VH * 3, cz + VD);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far  = VW * 10;
    sun.shadow.camera.left   = -VW * 2;
    sun.shadow.camera.right  =  VW * 2;
    sun.shadow.camera.top    =  VH * 2;
    sun.shadow.camera.bottom = -VH * 2;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xaabbff, 0.3);
    fill.position.set(-VW, VH * 0.5, -VD);
    scene.add(fill);

    // ── Cámara ───────────────────────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 200000);
    cameraRef.current = camera;
    const dist = Math.max(VW, VH, VD) * 1.9;
    camera.position.set(cx + dist * 0.7, cy + dist * 0.55, cz + dist * 0.95);
    camera.lookAt(cx, cy, cz);

    // ── Renderer ─────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.sortObjects = true;   // ordena transparentes correctamente
    el.appendChild(renderer.domElement);

    // ── Controles ────────────────────────────────────────────────────────────
    const controls = new MinimalOrbitControls(camera, renderer.domElement);
    controls.target.set(cx, cy, cz);
    controlsRef.current = controls;

    // ── Suelo ─────────────────────────────────────────────────────────────────
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(VW * 5, VD * 5),
      new THREE.MeshStandardMaterial({ color: 0x0d1424, roughness: 1, metalness: 0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, -0.5, cz);
    floor.receiveShadow = true;
    scene.add(floor);

    // Grid alineada al interior del vehículo
    const gridSize = Math.max(VW, VD);
    const grid = new THREE.GridHelper(gridSize * 1.5, 16, 0x1a2d45, 0x151f30);
    grid.position.set(cx, 0.2, cz);
    scene.add(grid);

    // ── Contenedor 3D ────────────────────────────────────────────────────────
    buildVehicleFrame(VW, VH, VD, scene);

    // ── Cajas de productos ───────────────────────────────────────────────────
    result.packed.forEach(box => buildProductBox(box, scene));

    // ── Animación ────────────────────────────────────────────────────────────
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = el.clientWidth;
      camera.aspect = w / H;
      camera.updateProjectionMatrix();
      renderer.setSize(w, H);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [result]);

  const setView = (view: 'perspective' | 'front' | 'side' | 'top') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const { vehicle_width: VW, vehicle_height: VH, vehicle_depth: VD } = result;
    const cx = VW / 2, cy = VH / 2, cz = VD / 2;
    const d = Math.max(VW, VH, VD) * 2.1;
    const positions: Record<string, [number, number, number]> = {
      perspective: [cx + d * 0.7, cy + d * 0.55, cz + d * 0.95],
      front:       [cx,           cy,             cz + d * 1.15],
      side:        [cx + d * 1.15, cy,            cz],
      top:         [cx,           cy + d * 1.15,  cz + 0.1],
    };
    const [px, py, pz] = positions[view];
    cam.position.set(px, py, pz);
    ctrl.target.set(cx, cy, cz);
  };

  const uniqueProducts = Array.from(
    new Map(result.packed.map(b => [b.product_id, b])).values()
  );

  return (
    <div className="viewer-wrap" style={{ height: 520 }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Leyenda */}
      {uniqueProducts.length > 0 && (
        <div className="viewer-legend">
          <p style={{ fontSize: '0.68rem', fontWeight: 700, marginBottom: 6,
                      color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Leyenda
          </p>
          {uniqueProducts.map(b => (
            <div key={b.product_id} className="legend-item">
              <div className="legend-color" style={{ background: b.color }} />
              <span style={{ color: 'var(--text-2)', fontSize: '0.72rem' }}>
                {b.reference} – {b.brand}
              </span>
            </div>
          ))}
          <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 6,
                        fontSize: '0.68rem', color: 'var(--text-3)' }}>
            {result.vehicle_width}×{result.vehicle_height}×{result.vehicle_depth} cm
          </div>
        </div>
      )}

      {/* Controles de cámara */}
      <div className="viewer-controls">
        {(['perspective', 'front', 'side', 'top'] as const).map(v => (
          <button key={v} className="btn-secondary btn-sm"
            style={{ fontSize: '0.7rem', padding: '4px 9px' }}
            onClick={() => setView(v)}>
            {v === 'perspective' ? '3D' : v === 'front' ? 'Frente' : v === 'side' ? 'Lateral' : 'Superior'}
          </button>
        ))}
      </div>

      {/* Ayuda */}
      <div style={{
        position: 'absolute', bottom: 12, left: 12, fontSize: '0.68rem',
        color: 'var(--text-3)', background: 'rgba(10,14,26,0.75)',
        padding: '4px 8px', borderRadius: 4,
      }}>
        🖱 Arrastrar: rotar · Scroll: zoom · Clic der: mover
      </div>
    </div>
  );
};
