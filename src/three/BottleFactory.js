import * as THREE from 'three';

function createLabelTexture(brandName, subtitle, size, darkText = true) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  ctx.fillStyle = darkText ? '#2b2013' : '#e6cfa3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '500 54px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(brandName.toUpperCase(), 256, 224);

  ctx.font = '400 18px "DM Sans", sans-serif';
  ctx.fillStyle = darkText ? 'rgba(43, 32, 19, 0.78)' : 'rgba(230, 207, 163, 0.84)';
  ctx.fillText(subtitle.toUpperCase(), 256, 272);

  ctx.font = '400 15px "DM Sans", sans-serif';
  ctx.fillText(size, 256, 338);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

const sharedShadowTex = createShadowTexture();

/**
 * Builds a procedural 3D perfume bottle matching the silhouette & palette
 * of the product config. Structured so real .glb models can be swapped in
 * via GLTFLoader without changing section controllers.
 */
export function createProceduralBottle(product, brandName = 'ATLIER') {
  const root = new THREE.Group();
  root.name = `bottle-${product.id}`;

  const bodyGroup = new THREE.Group();
  const capGroup = new THREE.Group();
  root.add(bodyGroup);
  root.add(capGroup);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(product.glassTint || '#ffffff'),
    metalness: 0.0,
    roughness: 0.06,
    transmission: 0.88,
    thickness: 0.6,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 0.96,
  });

  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(product.liquidColor || '#d9a25f'),
    emissive: new THREE.Color(product.liquidColor || '#d9a25f'),
    emissiveIntensity: 0.16,
    metalness: 0.05,
    roughness: 0.15,
    transmission: 0.45,
    ior: 1.38,
    envMapIntensity: 1.1,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d4b483'),
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.5,
  });

  const silverMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8dce0'),
    metalness: 0.92,
    roughness: 0.16,
    envMapIntensity: 1.6,
  });

  const silhouette = product.silhouette || 'wrap';
  const darkLabel = silhouette === 'wrap' || silhouette === 'fluted';

  // --- Body & Liquid by Silhouette ---
  let neckY = 0.82;
  let zFlatten = 0.72;

  if (silhouette === 'square') {
    const bodyGeo = new THREE.BoxGeometry(0.92, 1.08, 0.56, 4, 4, 4);
    const bodyMesh = new THREE.Mesh(bodyGeo, glassMat);
    bodyMesh.position.y = 0.54;
    bodyGroup.add(bodyMesh);

    const liqGeo = new THREE.BoxGeometry(0.78, 0.88, 0.44);
    const liqMesh = new THREE.Mesh(liqGeo, liquidMat);
    liqMesh.position.y = 0.51;
    bodyGroup.add(liqMesh);

    neckY = 1.08;
    zFlatten = 1.0;
  } else {
    let profile;
    if (silhouette === 'fluted') {
      profile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.32, 0.0),
        new THREE.Vector2(0.28, 0.18),
        new THREE.Vector2(0.42, 0.46),
        new THREE.Vector2(0.22, 0.78),
        new THREE.Vector2(0.38, 1.08),
        new THREE.Vector2(0.16, 1.12),
        new THREE.Vector2(0.0, 1.12),
      ];
      neckY = 1.12;
      zFlatten = 0.78;
    } else if (silhouette === 'twisted') {
      profile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.32, 0.0),
        new THREE.Vector2(0.36, 0.35),
        new THREE.Vector2(0.29, 0.65),
        new THREE.Vector2(0.38, 0.96),
        new THREE.Vector2(0.18, 1.16),
        new THREE.Vector2(0.0, 1.16),
      ];
      neckY = 1.16;
      zFlatten = 0.85;
    } else if (silhouette === 'swirl') {
      profile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.36, 0.02),
        new THREE.Vector2(0.50, 0.25),
        new THREE.Vector2(0.42, 0.58),
        new THREE.Vector2(0.22, 0.94),
        new THREE.Vector2(0.15, 1.05),
        new THREE.Vector2(0.0, 1.05),
      ];
      neckY = 1.05;
      zFlatten = 0.74;
    } else if (silhouette === 'teardrop') {
      profile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.32, 0.02),
        new THREE.Vector2(0.46, 0.28),
        new THREE.Vector2(0.36, 0.62),
        new THREE.Vector2(0.18, 0.96),
        new THREE.Vector2(0.14, 1.04),
        new THREE.Vector2(0.0, 1.04),
      ];
      neckY = 1.04;
      zFlatten = 0.82;
    } else {
      // 'wrap' (Hero & 01 Ambre Solaire)
      profile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.32, 0.01),
        new THREE.Vector2(0.47, 0.26),
        new THREE.Vector2(0.49, 0.56),
        new THREE.Vector2(0.38, 0.88),
        new THREE.Vector2(0.20, 1.02),
        new THREE.Vector2(0.0, 1.02),
      ];
      neckY = 1.02;
      zFlatten = 0.72;
    }

    const bodyGeo = new THREE.LatheGeometry(profile, 48);
    bodyGeo.scale(1, 1, zFlatten);
    const bodyMesh = new THREE.Mesh(bodyGeo, glassMat);
    bodyGroup.add(bodyMesh);

    const liqGeo = new THREE.LatheGeometry(profile, 36);
    liqGeo.scale(0.86, 0.84, zFlatten * 0.84);
    const liqMesh = new THREE.Mesh(liqGeo, liquidMat);
    liqMesh.position.y = 0.07;
    bodyGroup.add(liqMesh);

    // Sculptural gold wrap / base accent for Hero bottle
    if (silhouette === 'wrap') {
      const baseGeo = new THREE.CylinderGeometry(0.35, 0.31, 0.14, 40);
      baseGeo.scale(1, 1, zFlatten);
      const baseMesh = new THREE.Mesh(baseGeo, goldMat);
      baseMesh.position.y = 0.07;
      bodyGroup.add(baseMesh);

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, 0.14, 0.22),
        new THREE.Vector3(-0.47, 0.48, 0.18),
        new THREE.Vector3(-0.12, 0.78, 0.33),
        new THREE.Vector3(0.42, 0.72, 0.16),
        new THREE.Vector3(0.38, 0.36, -0.26),
      ]);
      const wrapGeo = new THREE.TubeGeometry(curve, 48, 0.068, 16, false);
      const wrapMesh = new THREE.Mesh(wrapGeo, goldMat);
      bodyGroup.add(wrapMesh);
    }

    if (silhouette === 'fluted') {
      const footGeo = new THREE.CylinderGeometry(0.24, 0.33, 0.18, 36);
      footGeo.scale(1, 1, zFlatten);
      const footMesh = new THREE.Mesh(footGeo, silverMat);
      footMesh.position.y = 0.09;
      bodyGroup.add(footMesh);
    }
  }

  // --- Atomizer Neck & Nozzle ---
  const neckMat = silhouette === 'fluted' || silhouette === 'twisted' ? silverMat : goldMat;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.09, 32), neckMat);
  collar.position.y = neckY + 0.04;
  bodyGroup.add(collar);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 24), neckMat);
  stem.position.y = neckY + 0.12;
  bodyGroup.add(stem);

  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.03, 16),
    new THREE.MeshStandardMaterial({ color: '#1a1a1c', metalness: 0.4, roughness: 0.4 })
  );
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, neckY + 0.14, 0.08);
  bodyGroup.add(nozzle);

  // --- Front Label ---
  const labelTex = createLabelTexture(brandName, product.subtitle || 'EAU DE PARFUM', product.size || '100 ML', darkLabel);
  const labelMat = new THREE.MeshBasicMaterial({
    map: labelTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.94,
  });
  const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.54), labelMat);
  labelPlane.position.set(0, neckY * 0.52, (silhouette === 'square' ? 0.285 : 0.49 * zFlatten) + 0.015);
  bodyGroup.add(labelPlane);

  // --- Cap Group (Separate for lift/tilt/spray animation) ---
  capGroup.position.set(0, neckY + 0.18, 0);
  const capStyle = product.capStyle || 'sculpted-gold';

  if (capStyle === 'silver-sphere') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), silverMat);
    cap.position.y = 0.08;
    capGroup.add(cap);
  } else if (capStyle === 'faceted-gold') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.30, 8), goldMat);
    cap.position.y = 0.11;
    capGroup.add(cap);
  } else if (capStyle === 'crystal-diamond' || capStyle === 'crystal-sculpt') {
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 1), glassMat);
    cap.scale.set(1.0, 1.25, 0.78);
    cap.position.y = 0.13;
    capGroup.add(cap);
  } else {
    // Sculpted gold pebble cap (Hero)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), goldMat);
    cap.scale.set(1.18, 0.86, 0.76);
    cap.rotation.z = 0.34;
    cap.position.y = 0.12;
    capGroup.add(cap);
  }

  // --- Soft Grounded Contact Shadow ---
  const shadowMat = new THREE.MeshBasicMaterial({
    map: sharedShadowTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.004;
  root.add(shadowMesh);

  root.userData = {
    product,
    bodyGroup,
    capGroup,
    capBaseY: neckY + 0.18,
    nozzleWorldOffset: new THREE.Vector3(0, neckY + 0.14, 0.12),
    shadowMesh,
    neckY,
  };

  return root;
}
