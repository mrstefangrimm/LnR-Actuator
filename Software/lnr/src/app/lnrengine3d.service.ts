import * as THREE from 'three';
import { Vector3 } from 'three';
import { ElementRef, Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LoadableObject, LoadedObject, NotLoadedObject } from 'threeobject';

@Injectable()
export class LnrEngine3dService implements OnDestroy {
  private readonly zero: Vector3 = new Vector3(0, 0, 0);

  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private scene: THREE.Scene;
  private controls: OrbitControls;
  private canvas: HTMLCanvasElement;
  private resizeObserver: ResizeObserver | null = null;
  private frameId: number | null = null;
  private renderScheduled = false;

  private readonly onResize = () => this.resize();
  private readonly onDomContentLoaded = () => this.requestRender();
  private readonly onControlsChange = () => this.requestRender();

  private meshes: THREE.Object3D[] = [];
  private groups: { object: LoadableObject; material: THREE.Material }[] = [];
  private materials: THREE.Material[] = [];
  private destroyed = false;

  private materialBlue: THREE.Material;
  private materialWhite: THREE.Material;
  private materialAnthracite: THREE.Material;
  private materialSilver: THREE.Material;
  private materialGold: THREE.Material;
  private materialWood: THREE.Material;
  private materialXray: THREE.Material;

  private groupStaticBaseSilver: LoadableObject = new NotLoadedObject();
  private groupStaticBaseGold: LoadableObject = new NotLoadedObject();
  private groupStaticBaseAnthracite: LoadableObject = new NotLoadedObject();
  private groupStaticBaseBlue: LoadableObject = new NotLoadedObject();
  groupStaticCoverBlue: LoadableObject = new NotLoadedObject();
  groupStaticCoverSilver: LoadableObject = new NotLoadedObject();
  groupCarriageSilver: LoadableObject = new NotLoadedObject();
  groupCarriageBlue: LoadableObject = new NotLoadedObject();
  groupCarriageGold: LoadableObject = new NotLoadedObject();
  groupCarriageAnthracite: LoadableObject = new NotLoadedObject();
  groupServoArmGold: LoadableObject = new NotLoadedObject();
  groupServoArmSilver: LoadableObject = new NotLoadedObject();
  groupServoArmAnthracite: LoadableObject = new NotLoadedObject();
  groupServoArmBlue: LoadableObject = new NotLoadedObject();
  groupRotationWhite: LoadableObject = new NotLoadedObject();
  groupRotationWood: LoadableObject = new NotLoadedObject();
  groupRotationBlue: LoadableObject = new NotLoadedObject();
  groupRotationSilver: LoadableObject = new NotLoadedObject();
  groupExtensionArm: LoadableObject = new NotLoadedObject();

  private ngZone = inject(NgZone);

  public constructor() {
    const baseUrl = document.getElementsByTagName('base')[0].href;
    console.info(LnrEngine3dService.name, "c'tor", 'base url', baseUrl);
  }

  ngOnDestroy() {
    console.info(LnrEngine3dService.name, 'ngOnDestroy');
    this.destroyed = true;
    if (this.frameId != null) {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = null;
    this.renderScheduled = false;
    window.removeEventListener('DOMContentLoaded', this.onDomContentLoaded);
    window.removeEventListener('resize', this.onResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.controls?.removeEventListener('change', this.onControlsChange);
    this.controls?.dispose();
    this.meshes.forEach((m) => {
      m.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
        }
      });
      this.scene?.remove(m);
    });
    this.meshes = [];
    this.groups = [];
    this.materials.forEach((m) => m.dispose());
    this.materials = [];
    this.renderer?.dispose();
  }

  createScene(canvas: ElementRef<HTMLCanvasElement>, width: number, height: number) {
    console.info(LnrEngine3dService.name, 'createScene');
    this.destroyed = false;

    this.canvas = canvas.nativeElement;
    const containerWidth = this.canvas.parentElement?.clientWidth;
    const w = containerWidth && containerWidth > 0 ? containerWidth : width;
    const h = height;
    console.debug(w, h);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true, // transparent background
      antialias: true, // smooth edges
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);

    // create the scene
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 800);
    this.camera.position.set(100, 150, 100);
    this.scene.add(this.camera);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.minDistance = 50;
    this.controls.maxDistance = 500;
    this.controls.addEventListener('change', this.onControlsChange);

    const light = new THREE.PointLight(0xffffff, 10, 0, 0);
    light.position.set(300, -700, 0);
    this.scene.add(light);

    const light2 = new THREE.PointLight(0xffffff, 10, 0, 0);
    light2.position.set(0, 500, 300);
    this.scene.add(light2);

    const hemiLight = new THREE.HemisphereLight();
    this.scene.add(hemiLight);

    this.materialBlue = new THREE.MeshStandardMaterial({
      color: 0x0000ff,
      roughness: 0.5,
      metalness: 0,
    });
    this.materialWhite = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0,
    });
    this.materialAnthracite = new THREE.MeshStandardMaterial({
      color: 0x383e42,
      roughness: 0.5,
      metalness: 0,
    });
    this.materialSilver = new THREE.MeshStandardMaterial({
      color: 0xaaa9ad,
      roughness: 0.5,
      metalness: 1.0,
    });
    this.materialGold = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      roughness: 0.5,
      metalness: 1.0,
    });
    this.materialWood = new THREE.MeshStandardMaterial({
      color: 0xba8c63,
      roughness: 0.5,
      metalness: 0,
    });
    this.materialXray = new THREE.MeshPhysicalMaterial({
      color: 0x0000ff,
      metalness: 0,
      roughness: 0,
      alphaTest: 0.5,
      depthWrite: false,
      transmission: 0.6,
      opacity: 0.5,
      transparent: true,
    });
    this.materials = [
      this.materialBlue,
      this.materialWhite,
      this.materialAnthracite,
      this.materialSilver,
      this.materialGold,
      this.materialWood,
      this.materialXray,
    ];
    this.groups = [];

    const servoArmOrigin = new Vector3(10.14, -46.93, 0);
    const rotationOrigin = new Vector3(8.43, 0, -19);
    const extensionArmOrigin = new Vector3(0.65, 2.41, 0);

    const groupConfigs: {
      origin: Vector3;
      material: THREE.Material;
      asset: string;
      visible: boolean;
      assign: (obj: LoadableObject) => void;
    }[] = [
      {
        origin: this.zero,
        material: this.materialBlue,
        asset: 'assets/LnR-VirmsGroupStaticCoverBlue.obj',
        visible: false,
        assign: (obj) => (this.groupStaticCoverBlue = obj),
      },
      {
        origin: this.zero,
        material: this.materialSilver,
        asset: 'assets/LnR-VirmsGroupStaticCoverSilver.obj',
        visible: false,
        assign: (obj) => (this.groupStaticCoverSilver = obj),
      },
      {
        origin: this.zero,
        material: this.materialSilver,
        asset: 'assets/LnR-VirmsGroupStaticBaseSilver.obj',
        visible: true,
        assign: (obj) => (this.groupStaticBaseSilver = obj),
      },
      {
        origin: this.zero,
        material: this.materialGold,
        asset: 'assets/LnR-VirmsGroupStaticBaseGold.obj',
        visible: true,
        assign: (obj) => (this.groupStaticBaseGold = obj),
      },
      {
        origin: this.zero,
        material: this.materialAnthracite,
        asset: 'assets/LnR-VirmsGroupStaticBaseAnthracite.obj',
        visible: true,
        assign: (obj) => (this.groupStaticBaseAnthracite = obj),
      },
      {
        origin: this.zero,
        material: this.materialBlue,
        asset: 'assets/LnR-VirmsGroupStaticBaseBlue.obj',
        visible: true,
        assign: (obj) => (this.groupStaticBaseBlue = obj),
      },
      {
        origin: this.zero,
        material: this.materialSilver,
        asset: 'assets/LnR-VirmsGroupCarriageSilver.obj',
        visible: true,
        assign: (obj) => (this.groupCarriageSilver = obj),
      },
      {
        origin: this.zero,
        material: this.materialBlue,
        asset: 'assets/LnR-VirmsGroupCarriageBlue.obj',
        visible: true,
        assign: (obj) => (this.groupCarriageBlue = obj),
      },
      {
        origin: this.zero,
        material: this.materialGold,
        asset: 'assets/LnR-VirmsGroupCarriageGold.obj',
        visible: true,
        assign: (obj) => (this.groupCarriageGold = obj),
      },
      {
        origin: this.zero,
        material: this.materialAnthracite,
        asset: 'assets/LnR-VirmsGroupCarriageAnthracite.obj',
        visible: true,
        assign: (obj) => (this.groupCarriageAnthracite = obj),
      },
      {
        origin: servoArmOrigin,
        material: this.materialGold,
        asset: 'assets/LnR-VirmsGroupServoArmGold.obj',
        visible: true,
        assign: (obj) => (this.groupServoArmGold = obj),
      },
      {
        origin: servoArmOrigin,
        material: this.materialSilver,
        asset: 'assets/LnR-VirmsGroupServoArmSilver.obj',
        visible: true,
        assign: (obj) => (this.groupServoArmSilver = obj),
      },
      {
        origin: servoArmOrigin,
        material: this.materialAnthracite,
        asset: 'assets/LnR-VirmsGroupServoArmAnthracite.obj',
        visible: true,
        assign: (obj) => (this.groupServoArmAnthracite = obj),
      },
      {
        origin: servoArmOrigin,
        material: this.materialBlue,
        asset: 'assets/LnR-VirmsGroupServoArmBlue.obj',
        visible: true,
        assign: (obj) => (this.groupServoArmBlue = obj),
      },
      {
        origin: rotationOrigin,
        material: this.materialWhite,
        asset: 'assets/LnR-VirmsGroupRotationWhite.obj',
        visible: true,
        assign: (obj) => (this.groupRotationWhite = obj),
      },
      {
        origin: rotationOrigin,
        material: this.materialWood,
        asset: 'assets/LnR-VirmsGroupRotationWood.obj',
        visible: true,
        assign: (obj) => (this.groupRotationWood = obj),
      },
      {
        origin: rotationOrigin,
        material: this.materialBlue,
        asset: 'assets/LnR-VirmsGroupRotationBlue.obj',
        visible: true,
        assign: (obj) => (this.groupRotationBlue = obj),
      },
      {
        origin: rotationOrigin,
        material: this.materialSilver,
        asset: 'assets/LnR-VirmsGroupRotationSilver.obj',
        visible: true,
        assign: (obj) => (this.groupRotationSilver = obj),
      },
      {
        origin: extensionArmOrigin,
        material: this.materialBlue,
        asset: 'assets/LnR-VirmsGroupExtensionArm.obj',
        visible: true,
        assign: (obj) => (this.groupExtensionArm = obj),
      },
    ];

    for (const cfg of groupConfigs) {
      this.loadGroup(cfg.origin, cfg.material, cfg.asset, cfg.visible, cfg.assign);
    }
  }

  private async loadGroup(
    origin: Vector3,
    material: THREE.Material,
    asset: string,
    visible: boolean,
    assign: (obj: LoadableObject) => void,
  ): Promise<void> {
    const model = LoadedObject.createFromSketchup(origin, this.zero, material);
    try {
      const object3d = await (visible ? model.load(asset) : model.loadInvisible(asset));
      if (this.destroyed) {
        model.dispose();
        return;
      }
      this.meshes.push(object3d);
      this.scene.add(object3d);
      assign(model);
      this.groups.push({ object: model, material });
      this.requestRender();
    } catch {
      console.warn(LnrEngine3dService.name, 'loadGroup', asset, 'not shown.');
      assign(new NotLoadedObject());
    }
  }

  animate() {
    console.debug(LnrEngine3dService.name, 'animate');

    // Run outside angular zones, because it could trigger heavy changeDetection cycles.
    this.ngZone.runOutsideAngular(() => {
      if (document.readyState !== 'loading') {
        this.requestRender();
      } else {
        window.addEventListener('DOMContentLoaded', this.onDomContentLoaded);
      }
      if (typeof ResizeObserver !== 'undefined' && this.canvas?.parentElement) {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(this.canvas.parentElement);
      }
      window.addEventListener('resize', this.onResize);
    });
  }

  requestRender() {
    if (this.renderScheduled || !this.renderer || !this.scene || !this.camera) {
      return;
    }
    this.renderScheduled = true;
    this.ngZone.runOutsideAngular(() => {
      this.frameId = requestAnimationFrame(() => {
        this.renderScheduled = false;
        this.frameId = null;
        this.renderer.render(this.scene, this.camera);
      });
    });
  }

  private resize() {
    const fallback = LnrEngine3dService.calcContentSize();
    const containerWidth = this.canvas?.parentElement?.clientWidth;
    const w = containerWidth && containerWidth > 0 ? containerWidth : fallback.width;
    const h = fallback.height;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(w, h);
    this.requestRender();
  }

  static calcContentSize(): { width: number; height: number } {
    const sideNavWidth = window.innerWidth > 620 ? window.innerWidth * 0.2 + 14 : 18;
    const contentWidth = window.innerWidth - sideNavWidth;

    const footerHeight =
      window.innerWidth > 620 ? window.innerHeight * 0.1 : window.innerHeight * 0.3;
    const contentHeight = window.innerHeight - footerHeight;

    return { width: contentWidth, height: contentHeight };
  }

  setTransparent(transparent: boolean) {
    console.info(LnrEngine3dService.name, 'setTransparent', transparent);
    for (const { object, material } of this.groups) {
      object.setMaterial(transparent ? this.materialXray : material);
    }
    this.requestRender();
  }
}
