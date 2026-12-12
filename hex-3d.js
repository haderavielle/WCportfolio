
import * as THREE from
  "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

import { GLTFLoader } from
  "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";

(() => {
  const container = document.createElement("div");
  container.id = "hex-3d-container";
  document.body.appendChild(container);

  // Scene
  const scene = new THREE.Scene();

  // Camera
  const camera = new THREE.PerspectiveCamera(
    30,
    1,
    0.1,
    100
  );

  camera.position.set(0, 1.4, 5);

  // Renderer
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  container.appendChild(renderer.domElement);

  // Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));

  const goldLight = new THREE.PointLight(
    0xffc45c,
    18,
    10
  );

  goldLight.position.set(2, 3, 3);
  scene.add(goldLight);

  const mainLight = new THREE.DirectionalLight(
    0xffffff,
    2
  );

  mainLight.position.set(-3, 5, 5);
  scene.add(mainLight);

  // Character
  const loader = new GLTFLoader();

  const clock = new THREE.Clock();

  let mixer;
  let model;
  let animations = {};
  let currentAction;

  loader.load(
    "hex-model/hex.glb",

    (gltf) => {
      model = gltf.scene;

      scene.add(model);

      // Center the model
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());

      model.position.sub(center);

      // Fit character inside viewer
      const maxDimension = Math.max(
        size.x,
        size.y,
        size.z
      );

      const scale = 2.7 / maxDimension;
      model.scale.setScalar(scale);

      // Animation mixer
      mixer = new THREE.AnimationMixer(model);

      gltf.animations.forEach((clip) => {
        animations[clip.name.toLowerCase()] =
          mixer.clipAction(clip);
      });

      // Start idle animation
      playAnimation("idle");

      console.log("Hex 3D loaded successfully!");
    },

    undefined,

    (error) => {
      console.error("Could not load Hex 3D model:", error);
    }
  );

  // Animation controller
  function playAnimation(name) {
    if (!mixer) return;

    const next = animations[name.toLowerCase()];

    if (!next) {
      console.warn("Animation not found:", name);
      return;
    }

    if (currentAction === next) return;

    next.reset();
    next.setLoop(THREE.LoopRepeat);
    next.fadeIn(0.3);

    if (currentAction) {
      currentAction.fadeOut(0.3);
    }

    next.play();
    currentAction = next;
  }

  // Allow Hex AI to control gestures
  window.hex3D = {
    play: playAnimation,

    greet() {
      playAnimation("wave");
    },

    think() {
      playAnimation("thinking");
    },

    talk() {
      playAnimation("talking");
    },

    happy() {
      playAnimation("happy");
    },

    listen() {
      playAnimation("listening");
    },

    idle() {
      playAnimation("idle");
    }
  };

  // Resize
  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  // Animation loop
  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    if (mixer) {
      mixer.update(delta);
    }

    renderer.render(scene, camera);
  }

  animate();

  
  // Connect character to existing chat interface

  const launcher = document.getElementById("hex-launcher");
  const panel = document.getElementById("hex-panel");
  const form = document.getElementById("hex-form");

  if (launcher && panel) {

    launcher.addEventListener("click", () => {
      document.body.classList.add("hex-chat-open");

      setTimeout(() => {
        window.hex3D?.greet();
      }, 400);
    });

    document.getElementById("hex-close")
      ?.addEventListener("click", () => {
        document.body.classList.remove("hex-chat-open");
        window.hex3D?.idle();
      });
  }

  if (form) {
    form.addEventListener("submit", () => {
      window.hex3D?.think();
    });
  }
  

})();
