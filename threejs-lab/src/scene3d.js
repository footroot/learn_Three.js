import * as THREE from 'three';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('#bg-canvas');

if (canvas && !prefersReducedMotion) {
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
        45,
        window.innerWidth / window.innerHeight,
        0.1,
        100
    );
    camera.position.set(0, 0, 5);

    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const uniforms = {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uScroll: { value: 0 },
        uHoverBoost: { value: 0 },
        uColorA: { value: new THREE.Color(0x08111d) },
        uColorB: { value: new THREE.Color(0x38bdf8) }
    };

    const vertexShader = /* glsl */ `
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uScroll;
        uniform float uHoverBoost;
        varying vec2 vUv;
        varying float vWave;

        void main() {
            vUv = uv;
            vec3 pos = position;

            float ampScale = 1.0 + uHoverBoost * 0.5;
            float speedScale = 1.0 + uHoverBoost * 0.1;

            float wave1 = sin(pos.x * 1.4 + uTime * 0.2 * speedScale) * 0.5 * ampScale;
            float wave2 = cos(pos.y * 1.6 + uTime * 0.65 * speedScale) * 0.99 * ampScale;
            float pointerInfluence = exp(-length(pos.xy - uPointer * 2.2) * 1.65) * (0.35 + uHoverBoost * 0.2);

            pos.z += wave1 + wave2 + pointerInfluence - uScroll * 0.4;
            vWave = wave1 + wave2 + pointerInfluence;

            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
    `;

    const fragmentShader = /* glsl */ `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uHoverBoost;
        varying vec2 vUv;
        varying float vWave;

        void main() {
            float mixStrength = clamp((vWave + 1.95) * 0.65, 0.0, 1.0);
            float colorAmount = clamp(10.45 + uHoverBoost * 10.25, 0.0, 0.85);
            vec3 color = mix(uColorA, uColorB, mixStrength * colorAmount);
            float alpha = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x) * (0.42 + uHoverBoost * 0.14);

            gl_FragColor = vec4(color, alpha);
        }
    `;

    const geometry = new THREE.PlaneGeometry(11, 7, 96, 96);
    const material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: true,
        wireframe: true
    });

    const waveMesh = new THREE.Mesh(geometry, material);
    waveMesh.rotation.x = -0.35;
    scene.add(waveMesh);

    const defaultColorB = new THREE.Color(0x38bdf8);
    const targetColorB = new THREE.Color(0x38bdf8);

    const targetPointer = new THREE.Vector2(0, 0);
    const currentPointer = new THREE.Vector2(0, 0);
    let targetScroll = 0;
    let currentScroll = 0;
    let targetHover = 0;
    let currentHover = 0;

    window.addEventListener('pointermove', (event) => {
        targetPointer.x = (event.clientX / window.innerWidth) * 2 - 1;
        targetPointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
    });

    window.addEventListener('scroll', () => {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        targetScroll = window.scrollY / maxScroll;
    }, { passive: true });

    window.addEventListener('portfolio:card-hover', (event) => {
        const isHovered = Boolean(event.detail?.hovered);
        targetHover = isHovered ? 1 : 0;

        if (isHovered && event.detail?.colorHex) {
            targetColorB.set(event.detail.colorHex);
        } else {
            targetColorB.copy(defaultColorB);
        }
    });

    const clock = new THREE.Clock();

    function animate() {
        const elapsed = clock.getElapsedTime();

        currentPointer.x = THREE.MathUtils.lerp(currentPointer.x, targetPointer.x, 0.06);
        currentPointer.y = THREE.MathUtils.lerp(currentPointer.y, targetPointer.y, 0.06);
        currentScroll = THREE.MathUtils.lerp(currentScroll, targetScroll, 0.06);
        currentHover = THREE.MathUtils.lerp(currentHover, targetHover, 0.06);

        uniforms.uTime.value = elapsed;
        uniforms.uPointer.value.copy(currentPointer);
        uniforms.uScroll.value = currentScroll;
        uniforms.uHoverBoost.value = currentHover;
        uniforms.uColorB.value.lerp(targetColorB, 0.06);

        waveMesh.rotation.z = currentPointer.x * 0.12;
        waveMesh.rotation.x = -0.35 + currentPointer.y * 0.08;

        renderer.render(scene, camera);
        requestAnimationFrame(animate);
    }
    animate();

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });
}