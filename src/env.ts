// "artifact" builds run inside a sandboxed claude.ai frame: no query strings,
// so sliders are remembered in this browser and Copy shares a text summary.
export const IS_ARTIFACT = import.meta.env.MODE === 'artifact' || import.meta.env.VITE_TARGET === 'artifact';
