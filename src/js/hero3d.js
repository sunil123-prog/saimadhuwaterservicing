import * as THREE from 'three';

const vertexShader = `
  uniform float uTime;
  uniform float uMode;
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  attribute vec4 aSeed;
  varying float vAlpha;
  varying float vMode;

  void main() {
    float age = fract(aSeed.x + uTime * (0.09 + aSeed.w * 0.16));
    vec3 p = position;
    vMode = uMode;
    float size = 2.0 + aSeed.y * 3.0;
    vAlpha = 0.45 * sin(age * 3.14159);

    if (uMode == 1.0) {
      float sweep = sin(uTime * 0.8) * 0.34;
      p.x = 1.26 - age * 2.55;
      p.y = 0.76 + sweep - age * (0.25 + aSeed.z * 1.25);
      p.z = 0.0;
      size = 1.5 + aSeed.y * 3.0;
      vAlpha = (1.0 - age) * 0.7;
    } else if (uMode == 2.0) {
      p.x *= 0.86;
      p.y = -0.43 + position.y * 0.55 + age * 0.44;
      size = 5.0 + aSeed.y * 18.0;
      vAlpha *= 0.68;
    } else {
      p.x += uPointer.x * aSeed.z * 0.10;
      p.y += uPointer.y * aSeed.z * 0.10 + 0.14 - age * (uMode == 4.0 ? 0.16 : 0.45);
      if (uMode == 3.0) {
        p.x += (age - 0.5) * 0.65;
        vAlpha *= 0.78;
      }
      if (uMode == -1.0) {
        p.y += 0.30 - age * 0.51;
        size *= 0.84;
        vAlpha *= 0.72;
      }
    }

    gl_Position = vec4(p.xy, 0.0, 1.0);
    gl_PointSize = size * uPixelRatio;
  }
`;

const fragmentShader = `
  varying float vAlpha;
  varying float vMode;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    if (vMode == 1.0) uv.y -= uv.x * 0.65;
    float d = length(uv * (vMode == 1.0 ? vec2(0.57, 1.45) : vec2(1.0)));
    if (d > 0.50) discard;
    float soft = 1.0 - smoothstep(0.06, 0.49, d);
    vec3 colour = vec3(0.44, 0.86, 1.0);
    if (vMode == 0.0) colour = vec3(0.85, 0.70, 0.46);
    if (vMode == 2.0) colour = vec3(0.96, 0.99, 1.0);
    gl_FragColor = vec4(colour, vAlpha * soft);
  }
`;

function createParticles(count) {
  const points = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let index = 0; index < count; index++) {
    points[index * 3] = Math.random() * 2.15 - 1.075;
    points[index * 3 + 1] = Math.random() * 2.1 - .9;
    for (let channel = 0; channel < 4; channel++) seeds[index * 4 + channel] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uMode: { value: -1 },
      uPixelRatio: { value: 1 },
      uPointer: { value: new THREE.Vector2() },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const particles = new THREE.Points(geometry, material);
  particles.frustumCulled = false;
  particles.renderOrder = 10;
  return particles;
}

function createView(element, particleCount, pixelCap) {
  const contextOptions = { alpha: true, antialias: false, powerPreference: 'low-power' };
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', contextOptions);
  if (!context) throw new Error('WebGL2 unavailable');

  const renderer = new THREE.WebGLRenderer({ ...contextOptions, canvas, context });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  canvas.className = 'water-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  element.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 1.2, 7.5);
  camera.lookAt(0, 0, 0);
  const particles = createParticles(particleCount);
  scene.add(particles);

  function resize() {
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;

    const ratio = Math.min(devicePixelRatio, pixelCap, Math.sqrt(2_300_000 / (width * height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    particles.material.uniforms.uPixelRatio.value = ratio;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(element);
  resize();

  return {
    canvas, renderer, scene, camera, particles,
    visible: false,
    disposed: false,
    dispose() {
      this.disposed = true;
      sizeObserver.disconnect();
      particles.geometry.dispose();
      particles.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

function disposeModel(model) {
  const textures = new Set();
  const materials = new Set();
  const geometries = new Set();
  model.traverse((node) => {
    if (node.geometry) geometries.add(node.geometry);
    if (!node.material) return;
    for (const material of [node.material].flat()) {
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}


function floorShader(shader) {
  return {
    ...shader,
    vertexShader: shader.vertexShader
      .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec2 vFloor;')
      .replace('vUv = textureMatrix', 'vFloor = uv * 2.0 - 1.0; vUv = textureMatrix'),
    fragmentShader: shader.fragmentShader
      .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec2 vFloor;')
      .replace(
        'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
        'float alpha = 1.0 - smoothstep(0.15, 1.0, length(vFloor));' +
        'float shade = 1.0 - smoothstep(0.0, 0.8, length(vFloor * vec2(1.8, 4.0)));' +
        'vec3 tint = mix(color, vec3(0.002, 0.005, 0.008), 0.7 * shade);' +
        'gl_FragColor = vec4(tint + base.rgb * 0.18, alpha * 0.7);',
      ),
  };
}

export function mountWater({ hero, stage, onUnavailable }) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const lowerPower = matchMedia('(pointer: coarse)').matches
    || (navigator.hardwareConcurrency || 8) <= 4
    || (navigator.deviceMemory || 8) <= 4;
  const pixelCap = lowerPower ? 1 : 1.4;
  const heroView = createView(hero, lowerPower ? 82 : 154, pixelCap);
  const pointer = new THREE.Vector2();
  const studioBackground = new THREE.Color(0x0b1e2b);
  let stageView;
  let car;
  let floor;
  let environment;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let drag;
  let rotation = 0;
  let disposed = false;
  let modelPromise;
  const listeners = new AbortController();
  const { signal } = listeners;
  let heroLost = false;

  function modelVisible() {
    return Boolean(car && hero.classList.contains('has-model'));
  }

  function draw(time) {
    frame = 0;
    if (document.hidden || motion.matches || disposed) return;
    const change = time - last;
    if (change > 1000 / (lowerPower ? 28 : 48)) {
      last = time;
      const delta = Math.min(change / 1000, .058);
      elapsed += delta;
      if (!heroLost && heroView.visible) {
        const { renderer, scene, camera, particles } = heroView;
        const uniforms = particles.material.uniforms;
        uniforms.uTime.value = elapsed;
        uniforms.uPointer.value.lerp(pointer, .07);
        if (car) {
          const visible = modelVisible();
          car.visible = floor.visible = visible;
          scene.background = visible ? studioBackground : null;
          if (visible) {
            const desktop = camera.aspect > 1.15;
            const scale = desktop ? .76 : Math.min(.83, camera.aspect * 1.08);
            car.scale.setScalar(scale);
            car.position.set(desktop ? Math.min(2.15, camera.aspect * .96) : 0, desktop ? -.6 : -1.34, 0);
            floor.position.set(car.position.x, car.position.y - .012, .42);
            const auto = Math.sin(elapsed * .48) * .22;
            car.rotation.y = THREE.MathUtils.lerp(car.rotation.y, -.34 + rotation + auto, .075);
            camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * .15, .055);
            camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.13 + pointer.y * .12, .055);
            camera.lookAt(0, 0, 0);
          }
        }
        renderer.render(scene, camera);
      }
      if (stageView?.visible) {
        const { renderer, scene, camera, particles } = stageView;
        particles.material.uniforms.uTime.value = elapsed;
        particles.material.uniforms.uMode.value = Number(stage.dataset.stage);
        renderer.render(scene, camera);
      }
    }
    wake();
  }

  function wake() {
    if (frame || document.hidden || motion.matches || disposed) return;
    if ((heroView.visible && !heroLost) || stageView?.visible) frame = requestAnimationFrame(draw);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === hero) {
        heroView.visible = entry.isIntersecting;
      } else {
        if (entry.isIntersecting && !stageView) {
          try {
            stageView = createView(stage, lowerPower ? 130 : 300, pixelCap);
          } catch {
            observer.unobserve(stage);
          }
        }
        if (stageView) stageView.visible = entry.isIntersecting;
      }
    }
    wake();
  });
  observer.observe(hero);
  observer.observe(stage);

  heroView.canvas.addEventListener('webglcontextlost', () => {
    heroLost = true;
    heroView.canvas.hidden = true;
    onUnavailable();
  }, { signal });

  hero.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) {
      rotation += (event.clientX - drag.x) * .011;
      drag.x = event.clientX;
    }
    const rect = hero.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
  }, { signal, passive: true });
  hero.addEventListener('pointerleave', () => pointer.set(0, 0), { signal });
  hero.addEventListener('pointerdown', (event) => {
    if (!modelVisible() || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX };
    hero.setPointerCapture(event.pointerId);
  }, { signal });
  hero.addEventListener('lostpointercapture', () => { drag = undefined; }, { signal });

  document.addEventListener('visibilitychange', wake, { signal });
  motion.addEventListener('change', () => {
    heroView.canvas.hidden = motion.matches || heroLost;
    if (stageView) stageView.canvas.hidden = motion.matches;
    wake();
  }, { signal });

  async function loadModel(url) {
    if (heroLost || disposed) throw new Error('3D display unavailable.');
    const [
      { GLTFLoader }, { KTX2Loader }, { Reflector }, { RoomEnvironment }, { default: basisJs }, { default: basisWasm },
    ] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/loaders/KTX2Loader.js'),
      import('three/addons/objects/Reflector.js'),
      import('three/addons/environments/RoomEnvironment.js'),
      import('three/examples/jsm/libs/basis/basis_transcoder.js?url'),
      import('three/examples/jsm/libs/basis/basis_transcoder.wasm?url'),
    ]);

    const manager = new THREE.LoadingManager();
    manager.setURLModifier((path) => {
      if (path.endsWith('basis_transcoder.js')) return basisJs;
      if (path.endsWith('basis_transcoder.wasm')) return basisWasm;
      return path;
    });
    const { renderer, scene } = heroView;
    const ktx2 = new KTX2Loader(manager).setWorkerLimit(lowerPower ? 1 : 2).detectSupport(renderer);
    let model;
    try {
      ({ scene: model } = await new GLTFLoader(manager).setKTX2Loader(ktx2).loadAsync(url));
    } finally {
      ktx2.dispose();
    }
    if (heroLost || disposed) {
      disposeModel(model);
      throw new Error('3D display unavailable.');
    }

    model.traverse((node) => {
      if (!node.isMesh) return;
      for (const material of [node.material].flat()) {
        if (/^Paint [12] Carmine$/.test(material.name)) material.color.set(0x739caa);
      }
    });

    // Orient the long axis along the screen and sit the tyres on the floor.
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    model.position.y += size.y / 2;
    const orientation = new THREE.Group();
    orientation.add(model);
    if (size.z > size.x) orientation.rotation.y = Math.PI / 2;
    orientation.scale.setScalar(4.24 / Math.max(size.x, size.z));
    car = new THREE.Group();
    car.add(orientation);
    car.visible = false;
    scene.add(car);

    const resolution = lowerPower ? 80 : 158;
    floor = new Reflector(new THREE.PlaneGeometry(11, 8), {
      color: 0x0b2534,
      textureWidth: resolution * 2,
      textureHeight: resolution,
      shader: floorShader(Reflector.ReflectorShader),
      multisample: 0,
    });
    floor.material.transparent = true;
    floor.material.depthWrite = false;
    floor.rotation.x = -Math.PI / 2;
    floor.visible = false;
    floor.renderOrder = 1;
    scene.add(floor);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    environment = pmrem.fromScene(room, .08);
    room.dispose();
    pmrem.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = .78;

    const fill = new THREE.DirectionalLight(0x13bfff, 2.6);
    fill.position.set(-3, 3, -4);
    const key = new THREE.DirectionalLight(0xe6fbff, 2.3);
    key.position.set(2, 4, 3);
    scene.add(fill, key);
    wake();
  }

  function dispose() {
    disposed = true;
    listeners.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    if (car) disposeModel(car);
    if (floor) {
      floor.geometry.dispose();
      floor.dispose();
    }
    environment?.dispose();
    stageView?.dispose();
    heroView.dispose();
  }

  addEventListener('pagehide', (event) => { if (!event.persisted) dispose(); }, { signal });
  return {
    loadModel(url) {
      modelPromise ??= loadModel(url).catch((error) => {
        modelPromise = undefined;
        throw error;
      });
      return modelPromise;
    },
  };
}
