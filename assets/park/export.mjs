import {writeFile} from 'node:fs/promises';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {authorParkKit} from '../../public/park-kit-models.js';

// The exporter reads binary blobs through FileReader in browsers.
globalThis.FileReader = class {
 async readAsArrayBuffer(blob){
  this.result=await blob.arrayBuffer();
  this.onloadend?.();
 }
};
const binary=await new GLTFExporter().parseAsync(authorParkKit(),{binary:true});
await writeFile(new URL('park-kit.glb',import.meta.url),Buffer.from(binary));
