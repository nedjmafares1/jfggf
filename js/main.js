import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

// 1. إعداد المشهد الأساسي
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf5f5f5); // لون خلفية فاتح كما في الصورة

const camera = new THREE.PerspectiveCamera(45, (window.innerWidth - 300) / window.innerHeight, 0.1, 1000);
camera.position.set(10, 5, 15);

const renderer = new THREE.WebGLRenderer({ 
    canvas: document.getElementById("scene"), 
    antialias: true,
    preserveDrawingBuffer: true 
});
renderer.setSize(window.innerWidth - 300, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// إضاءة قوية لضمان ظهور السيارة بوضوح
scene.add(new THREE.AmbientLight(0xffffff, 1.5));
const dLight = new THREE.DirectionalLight(0xffffff, 1);
dLight.position.set(5, 10, 7);
scene.add(dLight);

// 2. محرك تحميل السيارة وحل مشكلة الاختفاء
const loader = new GLTFLoader();
let carModel, paintableParts = [], decals = [];
const carDatabase = { 
    "cupra": "assets/cupra.glb", 
    "clio": "assets/clio.glb", 
    "car": "assets/car.glb" 
};

window.loadCar = function(path) {
    // تنظيف المشهد عند تحميل سيارة جديدة
    if (carModel) { 
        scene.remove(carModel); 
        paintableParts = []; 
        decals.forEach(d => scene.remove(d));
        decals = [];
    }

    loader.load(path, (gltf) => {
        carModel = gltf.scene;
        
        // --- الحل التقني للاختفاء: حساب المركز والحجم ---
        const box = new THREE.Box3().setFromObject(carModel);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        // إعادة وضع السيارة في مركز الإحداثيات (0,0,0) فوق الأرض
        carModel.position.x = -center.x;
        carModel.position.y = -box.min.y; // لتكون فوق الأرض تماماً
        carModel.position.z = -center.z;

        carModel.traverse((child) => {
            if (child.isMesh) {
                child.material = child.material.clone();
                const n = child.name.toLowerCase();
                
                // عزل الأجزاء القابلة للتلوين (تجنب المرايا والزجاج)
                const isGlass = n.includes("glass") || child.material.transparent;
                const isWheel = n.includes("tire") || n.includes("wheel");
                const isMirror = n.includes("mirr") || n.includes("side");

                if (!isGlass && !isWheel && !isMirror) {
                    paintableParts.push(child);
                }
            }
        });

        scene.add(carModel);
        
        // توجيه الكاميرا للمركز الجديد
        controls.target.set(0, size.y / 2, 0);
        controls.update();
        
    }, undefined, (err) => {
        console.error("خطأ في التحميل: تأكد من وجود الملف في مجلد assets", err);
    });
};

// تحميل السيارة الافتراضية عند فتح الموقع
loadCar(carDatabase["car"]);

// 3. التفاعل مع القائمة (الألوان والبحث)
document.getElementById("colorBtn").onclick = () => {
    const c = document.getElementById("colorPicker").value;
    paintableParts.forEach(p => p.material.color.set(c));
};

document.getElementById("searchBtn").onclick = () => {
    const q = document.getElementById("searchInput").value.toLowerCase().trim();
    if (carDatabase[q]) loadCar(carDatabase[q]);
    else alert("عذراً، هذه السيارة غير متوفرة حالياً");
};

// 4. تغيير زوايا الرؤية
window.changeView = (view) => {
    const dist = 12;
    if (view === 'front') camera.position.set(0, 3, dist);
    else if (view === 'back') camera.position.set(0, 3, -dist);
    else if (view === 'left') camera.position.set(dist, 3, 0);
    else if (view === 'right') camera.position.set(-dist, 3, 0);
    controls.update();
};

// 5. التحكم والتحريك
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

function animate() { 
    requestAnimationFrame(animate); 
    controls.update(); 
    renderer.render(scene, camera); 
}
animate();

// ضبط الحجم عند تغيير نافذة المتصفح
window.addEventListener('resize', () => {
    camera.aspect = (window.innerWidth - 300) / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth - 300, window.innerHeight);
});