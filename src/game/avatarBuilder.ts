import * as THREE from 'three';

export interface AvatarRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  headGroup: THREE.Group;
  robeMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  shadowDisc: THREE.Mesh;
}

export function createShadowDiscTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(12, 10, 9, 0.55)');
  grad.addColorStop(0.65, 'rgba(12, 10, 9, 0.2)');
  grad.addColorStop(1, 'rgba(12, 10, 9, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildDelegateAvatar(
  robeHex: string,
  accentHex = '#f59e0b',
  shadowTex?: THREE.CanvasTexture,
): AvatarRig {
  const root = new THREE.Group();

  // Contact shadow disc grounded just above floor
  const discTex = shadowTex ?? createShadowDiscTexture();
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: discTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a278,
    roughness: 0.72,
    metalness: 0.02,
  });
  const robeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(robeHex),
    roughness: 0.78,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xf8f5ef,
    roughness: 0.85,
    metalness: 0.02,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.35,
    metalness: 0.55,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.55,
    metalness: 0.15,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.6,
    metalness: 0.08,
  });

  // 1-2. Articulated Legs + Shoes
  const makeLeg = (xOffset: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.74, 0);

    const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.62, 10), shirtMat);
    trouser.position.y = -0.31;
    trouser.castShadow = true;
    legPivot.add(trouser);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.32), darkMat);
    shoe.position.set(0, -0.68, 0.04);
    shoe.castShadow = true;
    legPivot.add(shoe);

    return legPivot;
  };

  const leftLegPivot = makeLeg(-0.15);
  const rightLegPivot = makeLeg(0.15);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // 3. Lower Kurta Skirt / Tunic
  const lowerTunic = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.36, 0.6, 14), shirtMat);
  lowerTunic.position.y = 0.82;
  lowerTunic.castShadow = true;
  lowerTunic.receiveShadow = true;
  bodyPivot.add(lowerTunic);

  // 4. Torso Vest / Jubilee Coat
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.64, 14), robeMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // 5. Festival Sash / Trim Collar
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.04, 8, 18), accentMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 1.02;
  bodyPivot.add(sash);

  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), accentMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0.13, 1.36, 0.28);
  bodyPivot.add(badge);

  // 6. Messenger Satchel on back/hip
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.16), leatherMat);
  satchel.position.set(0, 1.22, -0.28);
  satchel.castShadow = true;
  bodyPivot.add(satchel);

  // 7-8. Articulated Arms + Hands
  const makeArm = (xOffset: number): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.48, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.5, 10), robeMat);
    sleeve.position.y = -0.24;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
    hand.position.y = -0.52;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArmPivot = makeArm(-0.37);
  const rightArmPivot = makeArm(0.37);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // 9-12. Head Group (Neck, Head, Eyes, Traditional Kufi Cap + Gold Rim)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 0);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 10), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), skinMat);
  head.position.y = 0.22;
  head.castShadow = true;
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, darkMat);
  leftEye.position.set(-0.08, 0.24, 0.2);
  const rightEye = new THREE.Mesh(eyeGeo, darkMat);
  rightEye.position.set(0.08, 0.24, 0.2);
  headGroup.add(leftEye, rightEye);

  const kufiBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.225, 0.235, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.8, metalness: 0.02 }),
  );
  kufiBase.position.y = 0.38;
  kufiBase.castShadow = true;
  headGroup.add(kufiBase);

  const kufiCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.8, metalness: 0.02 }),
  );
  kufiCrown.position.y = 0.43;
  headGroup.add(kufiCrown);

  const kufiBand = new THREE.Mesh(new THREE.TorusGeometry(0.232, 0.016, 8, 20), accentMat);
  kufiBand.rotation.x = Math.PI / 2;
  kufiBand.position.y = 0.34;
  headGroup.add(kufiBand);

  bodyPivot.add(headGroup);

  return {
    root,
    bodyPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    headGroup,
    robeMat,
    accentMat,
    shadowDisc,
  };
}
