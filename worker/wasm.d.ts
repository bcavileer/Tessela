declare module '*.wasm' {
  const module: WebAssembly.Module;
  export default module;
}

declare module '@jsquash/jpeg/encode.js' {
  export function init(module: WebAssembly.Module): Promise<void>;
  export default function encode(
    image: { data: Uint8ClampedArray; width: number; height: number },
    options: { quality: number }
  ): Promise<ArrayBuffer>;
}
