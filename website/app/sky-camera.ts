import * as THREE from "three";
import { atmosphere, ridge } from "./sky-atmosphere";

export type SkySource = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  mount: HTMLElement;
  freeze: (held: boolean) => void;
};

export function ease(start: number, end: number, now: number) {
  const f = THREE.MathUtils.clamp((now - start) / (end - start), 0, 1);
  return f * f * (3 - 2 * f);
}

function field(values: Uint8Array<ArrayBuffer>, width: number, height: number) {
  const map = new THREE.DataTexture(
    values,
    width,
    height,
    THREE.RedFormat,
    THREE.UnsignedByteType,
  );
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

// Keep the actual Orrery camera and sphere for the approach. The analytical
// globe uses the same screen radius, surface rotation and texture at handoff.
export function skyCamera(source: SkySource, picture: HTMLImageElement, textureImage: HTMLImageElement) {
  const { renderer, scene, camera, mesh, mount, freeze } = source;
  const canvas = renderer.domElement;
  const photo = new THREE.Texture(textureImage);
  photo.flipY = false;
  photo.needsUpdate = true;
  let seed = 84923;
  const randomMap = field(
    Uint8Array.from({ length: 512 * 512 }, () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed >>> 24;
    }),
    512,
    512,
  );
  const hill = field(
    Uint8Array.from(ridge, (v) => v - 820),
    ridge.length,
    1,
  );
  const uniforms = {
    time: { value: 0 },
    ratio: { value: 1 },
    px: { value: 1 / 900 },
    heightAngle: { value: 0 },
    rad: { value: 0 },
    origin: { value: new THREE.Vector3() },
    rect: { value: new THREE.Vector4() },
    hill: { value: hill },
    randomMap: { value: randomMap },
    photo: { value: photo },
    attitude: { value: new THREE.Matrix3() },
    ocean: { value: mesh.material.map },
    coverage: { value: 1 },
  };
  const screen = new THREE.Scene();
  const orthographic = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        "varying vec2 pos;void main(){pos=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: atmosphere,
    }),
  );
  screen.add(quad);
  quad.frustumCulled = false;
  const center = new THREE.Vector3(),
    view = new THREE.Vector3();
  let box: DOMRect;
  const origin = new THREE.Vector3();
  const shot = camera.clone();
  const focal = 0.5 / Math.tan((camera.fov * Math.PI) / 360);
  function measure() {
    box = mount.getBoundingClientRect();
    const photoBox = picture.getBoundingClientRect();
    uniforms.rect.value.set(
      photoBox.left / innerWidth,
      photoBox.top / innerHeight,
      photoBox.width / innerWidth,
      photoBox.height / innerHeight,
    );
    camera.updateMatrixWorld();
    mesh.updateWorldMatrix(true, false);
    mesh.getWorldPosition(center);
    view.copy(center).applyMatrix4(camera.matrixWorldInverse);
    view.set(view.x, -view.y, -view.z);
    const axis = mesh.matrixWorld
      .clone()
      .invert()
      .multiply(camera.matrixWorld)
      .scale(new THREE.Vector3(1, -1, -1));
    uniforms.attitude.value.setFromMatrix4(axis);
  }
  function draw(t: number) {
    // The site canvas starts below the toolbar. Expand it from that exact rectangle.
    const full = ease(0.08, 1.4, t);
    const height = THREE.MathUtils.lerp(box.height, innerHeight, full);
    const width = THREE.MathUtils.lerp(box.width, innerWidth, full);
    Object.assign(canvas.style, {
      position: "fixed",
      top: box.top * (1 - full) + "px",
      left: box.left * (1 - full) + "px",
      width: width + "px",
      height: height + "px",
    });
    uniforms.ratio.value = width / height;
    uniforms.px.value = 1 / height;
    const size = mesh.geometry.parameters.radius * mesh.scale.x;
    const initial = (focal * size) / Math.sqrt(view.lengthSq() - size * size);
    const delta = Math.log(0.245 / initial),
      k = Math.min(1, t / 1.47),
      speed = 2.19;
    const radius =
      initial *
      Math.exp(
        (3 * delta - 1.47 * speed) * k * k +
          (1.47 * speed - 2 * delta) * k * k * k +
          speed * Math.max(0, t - 1.47),
      );
    const angle = Math.atan(radius / focal);
    const progress = ease(0, 1.17, t),
      bounds = uniforms.rect.value;
    const horizon =
      0.547 -
      radius / Math.pow(1 + Math.pow(radius / 0.335, 4), 0.25) +
      0.095 * ease(2.04, 3.03, t) +
      (bounds.y + 0.903 * bounds.w - 0.307) * ease(2.62, 4.02, t);
    const pitch = angle + Math.atan((horizon - 0.5) / focal);
    origin
      .copy(view)
      .normalize()
      .lerp(
        new THREE.Vector3(
          0.036 * Math.sin(progress * Math.PI),
          Math.sin(pitch),
          Math.cos(pitch),
        ),
        progress,
      )
      .normalize();
    uniforms.origin.value.copy(origin);
    uniforms.rad.value = angle;
    uniforms.heightAngle.value = pitch;
    uniforms.time.value = t;
    const coverage = ease(0.69, 1.42, t);
    uniforms.coverage.value = coverage;
    if (coverage < 1) {
      shot.copy(camera);
      shot.aspect = width / height;
      shot.updateProjectionMatrix();
      const offset = new THREE.Vector3(origin.x, -origin.y, -origin.z)
        .multiplyScalar(size / Math.sin(angle))
        .applyQuaternion(camera.quaternion);
      shot.position.copy(center).sub(offset);
      shot.updateMatrixWorld();
      renderer.render(scene, shot);
    }
    if (coverage > 0) {
      renderer.autoClear = coverage === 1;
      try {
        renderer.render(screen, orthographic);
      } finally {
        renderer.autoClear = true;
      }
    }
  }
  freeze(true);
  measure();
  return {
    measure,
    draw,
    release() {
      for (const key of ["position", "top", "left", "width", "height"])
        canvas.style.removeProperty(key);
      freeze(false);
      photo.dispose();
      hill.dispose();
      randomMap.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
