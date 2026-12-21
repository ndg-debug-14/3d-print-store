// 3D preview for STL and 3MF files with three.js (loaded only when needed).
window.Viewer = (() => {
  const V = '0.170.0';
  const CDN = `https://esm.sh/three@${V}`;
  let libs = null;

  function load() {
    if (!libs) {
      libs = Promise.all([
        import(CDN),
        import(`${CDN}/examples/jsm/loaders/STLLoader.js`),
        import(`${CDN}/examples/jsm/loaders/3MFLoader.js`),
        import(`${CDN}/examples/jsm/controls/OrbitControls.js`)
      ]).catch(e => { libs = null; throw e; });
    }
    return libs;
  }

  // Draws the model in `box` and returns its size in mm { w, d, h }.
  async function show(box, buffer, fileName) {
    const [THREE, { STLLoader }, { ThreeMFLoader }, { OrbitControls }] = await load();
    const ext = (fileName.split('.').pop() || '').toLowerCase();

    let obj;
    if (ext === 'stl') {
      const geo = new STLLoader().parse(buffer);
      geo.computeVertexNormals();
      obj = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 }));
    } else if (ext === '3mf') {
      obj = new ThreeMFLoader().parse(buffer);
      obj.traverse(c => {
        if (c.isMesh && !c.material.color) c.material = new THREE.MeshStandardMaterial({ color: 0x22c55e });
      });
    } else {
      throw new Error('unsupported');
    }

    // STL and 3MF are Z-up; three.js is Y-up.
    const model = new THREE.Group();
    model.add(obj);
    model.rotation.x = -Math.PI / 2;
    model.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(model);
    if (bbox.isEmpty()) throw new Error('empty');
    const size = bbox.getSize(new THREE.Vector3());
    const center = bbox.getCenter(new THREE.Vector3());
    model.position.sub(center);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4f6fa);
    scene.add(model);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8892a6, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(1, 2, 1.5);
    scene.add(sun);
    // Print bed grid under the model.
    const span = Math.max(size.x, size.y, size.z);
    const grid = new THREE.GridHelper(span * 2, 20, 0xb8c0cf, 0xdfe3ea);
    grid.position.y = -size.y / 2;
    scene.add(grid);

    const width = box.clientWidth || 600;
    const height = 300;
    const camera = new THREE.PerspectiveCamera(40, width / height, span / 100, span * 20);
    camera.position.set(span * 1.2, span * 0.9, span * 1.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height);
    box.replaceChildren(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2;

    // Stop drawing once the preview is removed from the page.
    (function loop() {
      if (!renderer.domElement.isConnected) { renderer.dispose(); return; }
      controls.update();
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    })();

    return { w: size.x, d: size.z, h: size.y };
  }

  return { show };
})();
