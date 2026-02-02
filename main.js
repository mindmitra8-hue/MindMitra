import * as THREE from 'three';

class HeroRing {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, this.width / this.height, 0.1, 1000);
        this.camera.position.z = 4;

        this.renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true
        });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        this.initLights();
        this.createRing();
        this.animate();

        window.addEventListener('resize', () => this.onResize());
    }

    initLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const pointLight1 = new THREE.PointLight(0xa855f7, 200);
        pointLight1.position.set(5, 5, 5);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0xec4899, 200);
        pointLight2.position.set(-5, -5, 5);
        this.scene.add(pointLight2);

        const pointLight3 = new THREE.PointLight(0xf97316, 250);
        pointLight3.position.set(0, 0, 8);
        this.scene.add(pointLight3);
    }

    createRing() {
        const geometry = new THREE.TorusGeometry(1.8, 0.3, 100, 200);

        // Premium material with stable colors
        this.material = new THREE.MeshPhysicalMaterial({
            color: 0x222222,
            metalness: 0.9,
            roughness: 0.1,
            iridescence: 1.0,
            iridescenceIOR: 1.7,
            iridescenceThicknessRange: [200, 200], // Fixed range for stable color
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            reflectivity: 1.0,
        });

        this.ring = new THREE.Mesh(geometry, this.material);
        this.ring.rotation.x = Math.PI / 3;
        this.ring.rotation.y = Math.PI / 6;
        this.scene.add(this.ring);
    }

    onResize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;

        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(this.width, this.height);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = performance.now() * 0.001;

        // Steady rotation on the ring's own axis (like Earth)
        this.ring.rotation.z += 0.005;

        // Keep consistent orientation without floating
        this.ring.rotation.x = Math.PI / 3;
        this.ring.rotation.y = Math.PI / 8;

        // Subtle breathing scale (optional, keeping it very minimal)
        const scale = 1 + Math.sin(time * 0.5) * 0.02;
        this.ring.scale.set(scale, scale, scale);

        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new HeroRing();
});
