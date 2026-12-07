import * as THREE from "three";

export type ForgeDeparture = {
  surface: HTMLCanvasElement | HTMLImageElement | null;
  litSurface?: HTMLCanvasElement | HTMLImageElement;
  centerX: number;
  centerY: number;
  radius: number;
  release: () => void;
};

// Crop the original camera's projection, including its off-axis perspective.
// Only the sample density changes. The planet, light rig and tone mapping are live.
export function captureForge(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
  forge: THREE.Mesh, circle: {x: number; y: number; rawRadius: number}, mount: HTMLElement,
): Omit<ForgeDeparture, "release"> | null {
  if (!circle || circle.rawRadius <= 1 || renderer.getContext().isContextLost()) return null;
  const { x, y, rawRadius: radius } = circle;
  const bounds = mount.getBoundingClientRect();
  const size = renderer.getSize(new THREE.Vector2());
  const cropRadius = radius * 1.125;
  const closeup = camera.clone();
  closeup.setViewOffset(size.x, size.y, x-cropRadius, y-cropRadius, cropRadius*2, cropRadius*2);
  const layer = 27;
  closeup.layers.set(layer);
  const masks: [THREE.Object3D, number][] = [];
  function include(node: THREE.Object3D) {
    masks.push([node, node.layers.mask]);
    node.layers.enable(layer);
  }
  const surface = document.createElement("canvas");
  const litSurface = document.createElement("canvas");
  const ctx = surface.getContext("2d");
  const litCtx = litSurface.getContext("2d");
  if (!ctx || !litCtx) return null;
  const resolution = Math.min(1600, Math.max(1024, Math.ceil(Math.max(innerWidth,innerHeight)*devicePixelRatio)));
  surface.width = surface.height = 384;
  litSurface.width = litSurface.height = resolution;
  const fog = scene.fog;
  const key = new THREE.DirectionalLight(0xffeddf, 3);
  const fill = new THREE.HemisphereLight(0xf4ecff, 0x634b70, 1.8);
  const center = forge.getWorldPosition(new THREE.Vector3());
  key.target.position.copy(center);
  key.position.copy(center).add(new THREE.Vector3(-2,3,4).applyQuaternion(camera.quaternion));
  key.layers.set(layer);
  fill.layers.set(layer);
  const background = scene.background;
  let captured = false;
  const logicalSize = resolution / renderer.getPixelRatio();
  try {
    forge.traverse(include);
    scene.traverse(node => { if ((node as THREE.Light).isLight) include(node); });
    scene.background = null;
    renderer.setSize(surface.width / renderer.getPixelRatio(), surface.height / renderer.getPixelRatio(), false);
    renderer.render(scene, closeup);
    ctx.drawImage(renderer.domElement, 0, 0, surface.width, surface.height);
    // The close-up is lit at the destination. Keep the source camera and the
    // exact same texture coordinates so the light can rise without a dissolve between poses.
    scene.fog = null;
    scene.add(key, key.target, fill);
    renderer.setSize(logicalSize, logicalSize, false);
    renderer.render(scene, closeup);
    litCtx.drawImage(renderer.domElement, 0, 0, resolution, resolution);
    captured = true;
  } finally {
    for (const [node, mask] of masks) node.layers.mask = mask;
    scene.remove(key, key.target, fill);
    scene.fog = fog;
    scene.background = background;
    renderer.setSize(size.x, size.y, false);
    // A successful caller immediately redraws the original scene without the Forge.
    if (!captured) renderer.render(scene, camera);
  }
  return { surface, litSurface, centerX: bounds.left+x, centerY: bounds.top+y, radius };
}
