import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fadeInContent } from './motion.js';

const instances = new Set();

function onSceneKey(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      /INPUT|SELECT|TEXTAREA|BUTTON/.test(event.target?.tagName) || event.target?.isContentEditable) return;
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const visible = [...instances].filter(instance => instance.visible());
  if (!visible.length) return;
  const eventPath = event.composedPath?.() ?? [event.target];
  const targeted = visible.find(instance => eventPath.some(element =>
    element?.nodeType && instance.contains(element)));
  const focused = visible.find(instance => instance.contains(document.activeElement));
  const active = targeted ?? focused ?? visible.sort((a, b) => a.distance() - b.distance())[0];
  event.preventDefault();
  active.key(event.key);
}

/** Independent paired-image / 3D viewer. All DOM IDs use the supplied prefix. */
export function createSceneExplorer({
  prefix = '', scenes, getLanguage = () => 'en', sceneParam = 'scene',
  referenceKind = 'reference', lazy = false
}) {
  if (!Array.isArray(scenes) || !scenes.length) throw new Error('A scene explorer needs at least one scene.');
  const $ = id => document.getElementById(`${prefix}${id}`);
  const root = $('explorer');
  const strip = $('scene-strip');
  if (!root || !strip) throw new Error(`Missing scene explorer markup: ${prefix || 'reference'}`);
  const language = () => getLanguage() === 'zh' ? 'zh' : 'en';
  const raw = referenceKind === 'raw';
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const listen = (element, type, callback, options = {}) => {
    element.addEventListener(type, callback, { ...options, signal: lifetime.signal });
  };
  let activeIndex = 0;
  let visualization = 'texture';
  let requestId = 0;
  let selectionId = 0;
  let started = false;
  let has3D = false;
  let visible = false;
  let destroyed = false;
  let contextLost = false;
  let autoRotate = false;
  let model = null;
  let renderer, scene, camera, controls, resizeObserver;
  let status = 'preview';
  let progress = null;
  let imageZoom = 1, imageX = 0, imageY = 0, imageDrag = null;
  const originals = new Map();
  const customMaterials = new Set();
  const cards = [];
  const viewButtons = [...root.querySelectorAll('[data-view]')];

  function setStatus(value, loaded = null) {
    status = value;
    progress = loaded;
    root.dataset.loadState = value;
    updateStatus();
  }

  function updateStatus() {
    const english = language() === 'en';
    const labels = {
      preview: '', ready: '',
      loading: progress == null ? (english ? 'Loading 3D scene…' : '正在加载三维场景…') :
        `${english ? 'Loading' : '加载中'} ${progress}%`,
      error: english ? 'Could not load 3D. Showing the scene preview. Reload to retry.' :
        '三维加载失败，已显示场景预览。刷新页面可重试。',
      unavailable: english ? 'WebGL is unavailable. Showing the real scene preview.' :
        '当前环境不支持 WebGL，已显示真实场景预览。',
      interrupted: english ? '3D rendering paused. Showing the scene preview. Refresh to restore.' :
        '三维渲染暂时中断，已显示场景预览。刷新页面可恢复。'
    };
    $('model-status').textContent = labels[status] ?? '';
  }

  function showPreview() {
    $('model-panel').classList.remove('is-model-ready');
    $('model-poster').classList.remove('loaded');
  }

  function render() {
    if (renderer && !contextLost && !destroyed) renderer.render(scene, camera);
  }

  function init3D() {
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute('aria-label', raw ? 'Interactive raw 3D scene' : 'Interactive 3D scene');
      renderer.domElement.tabIndex = 0;
      $('canvas-host').appendChild(renderer.domElement);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(36, 1, .01, 100);
      scene.add(new THREE.HemisphereLight(0xffffff, 0xa6aeb9, 2.2));
      const keyLight = new THREE.DirectionalLight(0xfff7ea, 2);
      keyLight.position.set(3, 6, 4);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xc7ddff, .8);
      fillLight.position.set(-3, 2, -2);
      scene.add(fillLight);
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = .075;
      controls.autoRotateSpeed = .7;
      controls.autoRotate = autoRotate;
      controls.minDistance = .6;
      controls.maxDistance = 10;
      controls.maxPolarAngle = Math.PI * .49;
      controls.addEventListener('change', render);
      listen(renderer.domElement, 'webglcontextlost', event => {
        event.preventDefault();
        contextLost = true;
        showPreview();
        setStatus('interrupted');
      });
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe($('canvas-host'));
      renderer.setAnimationLoop(() => {
        if (!visible || document.hidden || contextLost || destroyed) return;
        controls.update();
        render();
      });
      return true;
    } catch (error) {
      renderer?.setAnimationLoop(null);
      renderer?.dispose();
      renderer?.domElement.remove();
      controls?.dispose();
      resizeObserver?.disconnect();
      renderer = null;
      console.warn('3D renderer unavailable:', error);
      showPreview();
      setStatus('unavailable');
      return false;
    }
  }

  function start() {
    if (started || destroyed) return;
    started = true;
    has3D = init3D();
    if (has3D) loadModel(scenes[activeIndex]);
  }

  function resize() {
    if (!renderer || contextLost || destroyed) return;
    const { clientWidth: width, clientHeight: height } = $('canvas-host');
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const previousAspect = camera.aspect;
    const nextAspect = width / height;
    if (model && previousAspect !== nextAspect) {
      const halfVertical = camera.fov * Math.PI / 360;
      const previousFov = Math.min(halfVertical, Math.atan(Math.tan(halfVertical) * previousAspect));
      const nextFov = Math.min(halfVertical, Math.atan(Math.tan(halfVertical) * nextAspect));
      const offset = camera.position.clone().sub(controls.target);
      offset.multiplyScalar(Math.sin(previousFov) / Math.sin(nextFov));
      camera.position.copy(controls.target).add(offset);
      controls.maxDistance = Math.max(controls.maxDistance, offset.length() * 3);
    }
    camera.aspect = nextAspect;
    camera.updateProjectionMatrix();
    render();
  }

  function resetCamera(top = false) {
    if (!controls || contextLost) return;
    const box = model ? new THREE.Box3().setFromObject(model) :
      new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1));
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(box.getSize(new THREE.Vector3()).length() / 2, .01);
    const fov = Math.min(camera.fov * Math.PI / 180,
      2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
    const distance = radius / Math.sin(fov / 2) * 1.04;
    controls.target.copy(center);
    const direction = top ? new THREE.Vector3(0, 1, .001) : new THREE.Vector3(1.1, .82, 1.15).normalize();
    camera.position.copy(center).addScaledVector(direction, distance);
    controls.minDistance = radius * .5;
    controls.maxDistance = distance * 3;
    controls.update();
    render();
  }

  function disposeModel(object) {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    const images = new Set();
    object.traverse(child => {
      if (!child.isMesh) return;
      geometries.add(child.geometry);
      const original = originals.get(child) ?? child.material;
      (Array.isArray(original) ? original : [original]).forEach(material => {
        if (!material) return;
        materials.add(material);
        Object.values(material).forEach(value => { if (value?.isTexture) textures.add(value); });
      });
    });
    geometries.forEach(geometry => geometry.dispose());
    textures.forEach(texture => {
      const image = texture.source?.data;
      if (image?.close) images.add(image);
      texture.dispose();
    });
    images.forEach(image => image.close());
    materials.forEach(material => material.dispose());
  }

  function clearModel() {
    if (model) {
      scene.remove(model);
      disposeModel(model);
      model = null;
    }
    originals.clear();
    customMaterials.forEach(material => material.dispose());
    customMaterials.clear();
  }

  function updateModelLabel() {
    const labels = raw ? {
      texture: ['RAW 3D SCENE', '原始三维场景'],
      geometry: ['RAW GEOMETRY', '原始场景几何'],
      normal: ['RAW SURFACE NORMALS', '原始场景表面法线']
    } : {
      texture: ['TEXTURED 3D REFERENCE', '纹理三维参考场景'],
      geometry: ['REFERENCE GEOMETRY', '参考场景几何'],
      normal: ['REFERENCE SURFACE NORMALS', '参考场景表面法线']
    };
    $('model-label').textContent = (labels[visualization] ?? labels.texture)[language() === 'en' ? 0 : 1];
  }

  function applyMaterial() {
    if (!model) return;
    model.traverse(child => {
      if (!child.isMesh) return;
      if (visualization === 'geometry') {
        if (!child.userData.geometryMaterial) {
          child.userData.geometryMaterial = new THREE.MeshStandardMaterial({
            color: 0xc5d3e5, roughness: .85, metalness: 0, side: THREE.DoubleSide
          });
          customMaterials.add(child.userData.geometryMaterial);
        }
        child.material = child.userData.geometryMaterial;
      } else if (visualization === 'normal') {
        if (!child.userData.normalMaterial) {
          child.userData.normalMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
          customMaterials.add(child.userData.normalMaterial);
        }
        child.material = child.userData.normalMaterial;
      } else child.material = originals.get(child);
    });
    render();
  }

  async function loadModel(item) {
    if (!has3D || destroyed) return;
    const currentRequest = ++requestId;
    showPreview();
    clearModel();
    setStatus(contextLost ? 'interrupted' : 'loading');
    if (contextLost) return;
    try {
      const gltf = await new GLTFLoader().loadAsync(item.model, event => {
        if (currentRequest !== requestId || destroyed || contextLost || !event.total) return;
        setStatus('loading', Math.round(event.loaded / event.total * 100));
      });
      if (currentRequest !== requestId || destroyed || contextLost) {
        disposeModel(gltf.scene);
        return;
      }
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const diameter = Math.max(size.x, size.y, size.z);
      if (!Number.isFinite(diameter) || diameter <= 0 || box.isEmpty()) {
        disposeModel(gltf.scene);
        throw new Error('The scene has no finite 3D surface bounds.');
      }
      gltf.scene.position.sub(center);
      const wrapper = new THREE.Group();
      wrapper.add(gltf.scene);
      wrapper.scale.setScalar(2 / diameter);
      model = wrapper;
      model.traverse(child => {
        if (!child.isMesh) return;
        originals.set(child, child.material);
        (Array.isArray(child.material) ? child.material : [child.material]).forEach(material => {
          material.side = THREE.DoubleSide;
          if (material.map) material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        });
      });
      scene.add(model);
      applyMaterial();
      resize();
      resetCamera();
      setStatus('ready');
      $('model-poster').classList.add('loaded');
      $('model-panel').classList.add('is-model-ready');
      fadeInContent($('canvas-host'), 600);
    } catch (error) {
      if (currentRequest !== requestId || destroyed) return;
      clearModel();
      showPreview();
      console.error('Could not load scene:', error);
      setStatus(contextLost ? 'interrupted' : 'error');
    }
  }

  function updateSceneInfo() {
    const item = scenes[activeIndex];
    const english = language() === 'en';
    const city = item.city || item.name || (english ? 'Scene' : '场景');
    $('scene-number').textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${scenes.length}`;
    $('scene-city').textContent = city;
    const note = $('quality-note');
    if (note) {
      note.textContent = typeof item.qualityNote === 'string' ? item.qualityNote :
        (item.qualityNote?.[language()] ?? item.qualityNote?.en ?? '');
      note.hidden = !note.textContent;
    }
    $('satellite-image').alt = `${city}: ${english ? 'satellite image' : '卫星影像'}`;
    $('model-poster').alt = `${city}: ${raw ? (english ? 'raw 3D scene preview' : '原始三维场景预览') :
      (english ? 'textured 3D reference preview' : '纹理三维参考场景预览')}`;
  }

  function selectScene(index, updateHash = true) {
    if (destroyed) return;
    const currentSelection = ++selectionId;
    activeIndex = ((index % scenes.length) + scenes.length) % scenes.length;
    const item = scenes[activeIndex];
    updateSceneInfo();
    $('satellite-image').src = item.satellite;
    Promise.resolve($('satellite-image').decode?.()).then(() => {
      if (currentSelection === selectionId && !destroyed) fadeInContent($('satellite-viewport'));
    }).catch(() => {});
    $('model-poster').src = item.preview || item.thumbnail;
    cards.forEach((button, i) => {
      button.classList.toggle('active', i === activeIndex);
      button.setAttribute('aria-pressed', i === activeIndex);
    });
    resetImage();
    if (started) loadModel(item);
    else if (!lazy || updateHash) start();
    if (updateHash) {
      const url = new URL(location.href);
      url.searchParams.set(sceneParam, item.id);
      history.replaceState(null, '', url);
    }
  }

  function updateImage() {
    const limitX = $('satellite-viewport').clientWidth * (imageZoom - 1) / 2;
    const limitY = $('satellite-viewport').clientHeight * (imageZoom - 1) / 2;
    imageX = Math.max(-limitX, Math.min(limitX, imageX));
    imageY = Math.max(-limitY, Math.min(limitY, imageY));
    $('satellite-image').style.transform = `translate(${imageX}px,${imageY}px) scale(${imageZoom})`;
    $('image-zoom-level').textContent = `${imageZoom.toFixed(1)}×`;
  }
  function resetImage() { imageZoom = 1; imageX = 0; imageY = 0; updateImage(); }
  function zoomImage(amount) { imageZoom = Math.max(1, Math.min(5, imageZoom * amount)); updateImage(); }

  function translate() {
    const english = language() === 'en';
    strip.setAttribute('aria-label', english ? `Choose one of ${scenes.length} ${raw ? 'raw ' : 'paired '}scenes` :
      `选择 ${scenes.length} 组${raw ? '原始' : '配对'}场景之一`);
    const labels = {
      previous: ['Previous scene', '上一场景'], next: ['Next scene', '下一场景'],
      'reset-camera': ['Reset camera', '重置视角'],
      'top-camera': ['Top view', '俯视'], 'auto-rotate': ['Toggle automatic rotation', '切换自动旋转'],
      'image-zoom-in': ['Zoom satellite in', '放大卫星影像'],
      'image-zoom-out': ['Zoom satellite out', '缩小卫星影像'], 'image-reset': ['Reset satellite view', '重置卫星影像']
    };
    Object.entries(labels).forEach(([id, pair]) => $(id).setAttribute('aria-label', pair[english ? 0 : 1]));
    updateSceneInfo();
    updateModelLabel();
    updateStatus();
  }

  scenes.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scene-card';
    button.setAttribute('aria-label', `${String(index + 1).padStart(2, '0')}. ${item.city || item.name || 'Scene'}`);
    button.setAttribute('aria-pressed', 'false');
    const image = document.createElement('img');
    image.src = item.thumbnail || item.preview;
    image.alt = '';
    image.loading = 'lazy';
    const label = document.createElement('div');
    label.className = 'thumb-label';
    const number = document.createElement('span');
    number.textContent = `${String(index + 1).padStart(2, '0')} `;
    label.append(number, document.createTextNode(item.city || item.name || 'Scene'));
    button.append(image, label);
    listen(button, 'click', () => selectScene(index));
    strip.appendChild(button);
    cards.push(button);
  });
  listen($('previous'), 'click', () => selectScene(activeIndex - 1));
  listen($('next'), 'click', () => selectScene(activeIndex + 1));
  listen($('reset-camera'), 'click', () => resetCamera());
  listen($('top-camera'), 'click', () => resetCamera(true));
  listen($('auto-rotate'), 'click', () => {
    autoRotate = !autoRotate;
    if (controls) controls.autoRotate = autoRotate;
    $('auto-rotate').setAttribute('aria-pressed', autoRotate);
    $('auto-rotate').textContent = autoRotate ? 'Ⅱ' : '▶';
  });
  viewButtons.forEach(button => listen(button, 'click', () => {
    visualization = button.dataset.view;
    viewButtons.forEach(other => {
      other.classList.toggle('active', other === button);
      other.setAttribute('aria-pressed', other === button);
    });
    updateModelLabel();
    applyMaterial();
    resize();
    if (model) fadeInContent($('canvas-host'), 300);
  }));
  listen($('image-zoom-in'), 'click', () => zoomImage(1.3));
  listen($('image-zoom-out'), 'click', () => zoomImage(1 / 1.3));
  listen($('image-reset'), 'click', resetImage);
  listen($('satellite-viewport'), 'wheel', event => {
    event.preventDefault();
    zoomImage(event.deltaY < 0 ? 1.08 : 1 / 1.08);
  }, { passive: false });
  listen($('satellite-viewport'), 'pointerdown', event => {
    imageDrag = { x: event.clientX, y: event.clientY, offsetX: imageX, offsetY: imageY };
    event.currentTarget.setPointerCapture(event.pointerId);
  });
  listen($('satellite-viewport'), 'pointermove', event => {
    if (!imageDrag) return;
    imageX = imageDrag.offsetX + event.clientX - imageDrag.x;
    imageY = imageDrag.offsetY + event.clientY - imageDrag.y;
    updateImage();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type =>
    listen($('satellite-viewport'), type, () => { imageDrag = null; }));
  listen($('satellite-viewport'), 'keydown', event => {
    if (['+', '=', '-', '0'].includes(event.key)) event.preventDefault();
    if (event.key === '+' || event.key === '=') zoomImage(1.3);
    if (event.key === '-') zoomImage(1 / 1.3);
    if (event.key === '0') resetImage();
  });
  listen(motionPreference, 'change', () => {
    if (!motionPreference.matches) return;
    autoRotate = false;
    if (controls) controls.autoRotate = false;
    $('auto-rotate').setAttribute('aria-pressed', 'false');
    $('auto-rotate').textContent = '▶';
  });

  const inViewport = element => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight;
  };
  const keyboardInstance = {
    visible: () => !destroyed && (inViewport(root) || inViewport(strip)),
    contains: element => root.contains(element) || strip.contains(element),
    distance: () => {
      const box = root.getBoundingClientRect();
      return Math.abs((box.top + box.bottom) / 2 - innerHeight / 2);
    },
    key: key => {
      if (key === 'ArrowRight') selectScene(activeIndex + 1);
      else if (key === 'ArrowLeft') selectScene(activeIndex - 1);
    }
  };
  if (!instances.size) document.addEventListener('keydown', onSceneKey);
  instances.add(keyboardInstance);
  const visibilityObserver = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
  }, { rootMargin: '60px' });
  visibilityObserver.observe(root);
  const startObserver = lazy ? new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    start();
    startObserver.disconnect();
  }, { rootMargin: '300px' }) : null;
  startObserver?.observe(root);

  const requestedScene = scenes.findIndex(item => item.id === new URLSearchParams(location.search).get(sceneParam));
  setStatus('preview');
  selectScene(requestedScene < 0 ? 0 : requestedScene, false);
  translate();

  return {
    translate,
    selectScene,
    getState: () => ({ activeIndex, sceneId: scenes[activeIndex].id, visualization, started, status }),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      requestId++;
      selectionId++;
      lifetime.abort();
      visibilityObserver.disconnect();
      startObserver?.disconnect();
      resizeObserver?.disconnect();
      renderer?.setAnimationLoop(null);
      controls?.dispose();
      clearModel();
      renderer?.dispose();
      renderer?.domElement.remove();
      cards.forEach(card => card.remove());
      instances.delete(keyboardInstance);
      if (!instances.size) document.removeEventListener('keydown', onSceneKey);
    }
  };
}
