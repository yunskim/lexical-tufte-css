/** HTML policy shared by imported, published, and editor video frames. */
export const EMBED_FRAME_POLICY=Object.freeze({
 loading:'lazy',
 referrerpolicy:'strict-origin-when-cross-origin',
 sandbox:'allow-scripts allow-same-origin allow-presentation',
 allowfullscreen:''
} as const);
