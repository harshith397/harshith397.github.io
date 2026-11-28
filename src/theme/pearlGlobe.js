import * as THREE from "three";

/**
 * Seamless warm-ivory porcelain/pearl surface texture for glossy ceramic globes
 */
export const createPearlTexture = () => {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  // Warm ivory base matching the reference pearl/ceramic globe
  ctx.fillStyle = "#f5f1e6";
  ctx.fillRect(0, 0, size, size);

  // Subtle organic porcelain tone variations (tileable horizontally, soft toward poles)
  const spots = [
    { x: 0.18, y: 0.35, r: 0.28, color: "rgba(252, 249, 241, 0.45)" },
    { x: 0.62, y: 0.48, r: 0.32, color: "rgba(235, 229, 214, 0.35)" },
    { x: 0.85, y: 0.3, r: 0.24, color: "rgba(253, 250, 244, 0.4)" },
    { x: 0.4, y: 0.68, r: 0.3, color: "rgba(232, 225, 210, 0.32)" },
  ];

  spots.forEach(({ x, y, r, color }) => {
    const radius = r * size;
    [-1, 0, 1].forEach((tileOffset) => {
      const cx = (x + tileOffset) * size;
      const cy = y * size;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(245, 241, 230, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    });
  });

  // Smoothly blend poles to uniform ivory so UV pinching is invisible
  const poleFadeTop = ctx.createLinearGradient(0, 0, 0, size * 0.18);
  poleFadeTop.addColorStop(0, "rgba(245, 241, 230, 1)");
  poleFadeTop.addColorStop(1, "rgba(245, 241, 230, 0)");
  ctx.fillStyle = poleFadeTop;
  ctx.fillRect(0, 0, size, size * 0.18);

  const poleFadeBottom = ctx.createLinearGradient(0, size * 0.82, 0, size);
  poleFadeBottom.addColorStop(0, "rgba(245, 241, 230, 0)");
  poleFadeBottom.addColorStop(1, "rgba(245, 241, 230, 1)");
  ctx.fillStyle = poleFadeBottom;
  ctx.fillRect(0, size * 0.82, size, size * 0.18);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
};

/**
 * Softbox canvas texture for crisp studio specular highlights on glossy clearcoat
 */
const createSoftboxTexture = (segmented = false) => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, 256, 256);

  const drawRoundedRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  if (segmented) {
    // Subtle multi-pane overhead studio softbox (creates soft top sheen)
    ctx.filter = "blur(8px)";
    ctx.fillStyle = "rgba(255, 253, 247, 0.9)";
    drawRoundedRect(24, 52, 92, 152, 24);
    ctx.fill();
    drawRoundedRect(140, 52, 92, 152, 24);
    ctx.fill();
  } else {
    // Crisp primary upper-left studio softbox highlight
    ctx.filter = "blur(10px)";
    const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 118);
    grad.addColorStop(0, "rgba(255, 255, 252, 1)");
    grad.addColorStop(0.65, "rgba(255, 253, 246, 0.92)");
    grad.addColorStop(1, "rgba(255, 253, 246, 0)");
    ctx.fillStyle = grad;
    drawRoundedRect(24, 24, 208, 208, 56);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
};

/**
 * Generates an HDR-like Studio Softbox Environment Map via PMREMGenerator
 */
export const createStudioEnvironment = (renderer) => {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Warm studio enclosure dome (equirectangular vertical gradient)
  const domeCanvas = document.createElement("canvas");
  domeCanvas.width = 64;
  domeCanvas.height = 128;
  const domeCtx = domeCanvas.getContext("2d");
  const domeGrad = domeCtx.createLinearGradient(0, 0, 0, 128);
  domeGrad.addColorStop(0, "#faf7ef");
  domeGrad.addColorStop(0.45, "#ece7da");
  domeGrad.addColorStop(0.75, "#d8d1c2");
  domeGrad.addColorStop(1, "#c7bfb0");
  domeCtx.fillStyle = domeGrad;
  domeCtx.fillRect(0, 0, 64, 128);

  const domeTex = new THREE.CanvasTexture(domeCanvas);
  domeTex.colorSpace = THREE.SRGBColorSpace;

  const domeGeo = new THREE.SphereGeometry(30, 32, 24);
  const domeMat = new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  // Primary upper-left studio softbox -> crisp bright glossy reflection
  const keySoftboxTex = createSoftboxTexture(false);
  const keyGeo = new THREE.PlaneGeometry(11, 15);
  const keyMat = new THREE.MeshBasicMaterial({
    map: keySoftboxTex,
    transparent: true,
    color: new THREE.Color(2.9, 2.86, 2.78),
  });
  const keyPanel = new THREE.Mesh(keyGeo, keyMat);
  keyPanel.position.set(-9.5, 9.5, 11);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  // Secondary overhead window softbox -> gentle top specular sheen
  const topSoftboxTex = createSoftboxTexture(true);
  const topGeo = new THREE.PlaneGeometry(13, 7);
  const topMat = new THREE.MeshBasicMaterial({
    map: topSoftboxTex,
    transparent: true,
    color: new THREE.Color(1.9, 1.88, 1.82),
  });
  const topPanel = new THREE.Mesh(topGeo, topMat);
  topPanel.position.set(0.5, 14, 4);
  topPanel.lookAt(0, 0, 0);
  envScene.add(topPanel);

  // Subtle lower-right warm bounce card for rim definition against white page
  const bounceGeo = new THREE.PlaneGeometry(16, 12);
  const bounceMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.15, 1.12, 1.05),
  });
  const bouncePanel = new THREE.Mesh(bounceGeo, bounceMat);
  bouncePanel.position.set(11, -5, 6);
  bouncePanel.lookAt(0, 0, 0);
  envScene.add(bouncePanel);

  const envRT = pmremGenerator.fromScene(envScene, 0.025);

  domeGeo.dispose();
  domeMat.dispose();
  domeTex.dispose();
  keyGeo.dispose();
  keyMat.dispose();
  keySoftboxTex.dispose();
  topGeo.dispose();
  topMat.dispose();
  topSoftboxTex.dispose();
  bounceGeo.dispose();
  bounceMat.dispose();
  pmremGenerator.dispose();

  return envRT;
};

/**
 * Configures studio environment reflections, warm diffuse lighting, and pearl texture
 * for a Three.js scene. Returns { pearlTexture, dispose }.
 */
export const setupPearlGlobeScene = (scene, renderer) => {
  const studioEnvRT = createStudioEnvironment(renderer);
  scene.environment = studioEnvRT.texture;

  const ambientLight = new THREE.AmbientLight(0xfbf8f1, 0.38);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xfffdf9, 0xd4ccbc, 0.65);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.25);
  keyLight.position.set(-7, 11, 10);
  scene.add(keyLight);

  const rimFillLight = new THREE.DirectionalLight(0xfffcf5, 0.35);
  rimFillLight.position.set(8, -4, -6);
  scene.add(rimFillLight);

  const pearlTexture = createPearlTexture();

  const dispose = () => {
    pearlTexture.dispose();
    studioEnvRT.dispose();
  };

  return { pearlTexture, dispose };
};

/**
 * Shared Glossy Warm-Ivory / Pearl Ceramic Material matching reference globe
 */
export const createPearlGlobeMaterial = (pearlTexture, opacity = 1.0) =>
  new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#f6f2e7"),
    map: pearlTexture,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.055,
    ior: 1.52,
    reflectivity: 0.92,
    envMapIntensity: 0.95,
    sheen: 0.2,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color("#fffcf5"),
    transparent: true,
    opacity,
  });
