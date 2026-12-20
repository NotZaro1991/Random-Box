import { cp, mkdir } from 'node:fs/promises';

await mkdir('vendor/three', { recursive: true });
await cp('node_modules/three/build', 'vendor/three/build', { recursive: true });
await cp('node_modules/three/examples/jsm', 'vendor/three/examples/jsm', { recursive: true });

// ให้ /assets/... ที่ frontend เรียก ตรงกับไฟล์จริงใน public/assets
await cp('public/assets', 'assets', { recursive: true });

console.log('three → vendor/three, public/assets → assets');
