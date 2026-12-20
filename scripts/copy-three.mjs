import { cp, mkdir } from 'node:fs/promises';

await mkdir('vendor/three', { recursive: true });
await cp('node_modules/three/build', 'vendor/three/build', { recursive: true });
await cp('node_modules/three/examples/jsm', 'vendor/three/examples/jsm', { recursive: true });
console.log('three copied to vendor/three');
