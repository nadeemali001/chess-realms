/**
 * Shared living-stone material (09-ANIMATION-SPEC §4): MeshStandardMaterial extended with
 * `uAwaken` (0 dormant → 1 awake: cracks glow in the rune colour, roughness drops) and `uRuneColor`.
 * Cracks are procedural in object space until real rune/crack masks exist.
 */
import { Color, MeshBasicMaterial, MeshStandardMaterial, type Mesh, type Object3D } from 'three';
import type { FactionManifest } from '@chess-realms/factions';
import { stoneMaps } from '@/game/board/stoneTexture';
import type { Slot } from './placeholders';

export interface AwakenUniforms {
  uAwaken: { value: number }; uRuneColor: { value: Color };
  /** Faction recolour for GLB models (ADR-023). */
  uTint: { value: Color }; uTintStrength: { value: number };
  /** Rim glow for the side to move (0..1). */
  uHighlight: { value: number };
}

export interface CharacterMaterials {
  bySlot: Record<Slot, MeshStandardMaterial | MeshBasicMaterial>;
  uniforms: AwakenUniforms;
  /** Call every frame with the current awaken amount (0..1). */
  setAwaken: (a: number) => void;
}

function livingStone(params: ConstructorParameters<typeof MeshStandardMaterial>[0], u: AwakenUniforms, cracks: boolean) {
  return patchLivingStone(new MeshStandardMaterial(params), u, cracks);
}

/**
 * Add the awaken behaviour to any MeshStandardMaterial (placeholders, and GLB models' own PBR materials).
 * Cracks are procedural in object space until models ship a rune/crack mask (08 §1).
 */
export function patchLivingStone<M extends MeshStandardMaterial>(m: M, u: AwakenUniforms, cracks: boolean, tint = false): M {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uAwaken = u.uAwaken;
    shader.uniforms.uRuneColor = u.uRuneColor;
    shader.uniforms.uTint = u.uTint;
    shader.uniforms.uTintStrength = u.uTintStrength;
    shader.uniforms.uHighlight = u.uHighlight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCrObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrObj = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCrObj;\nuniform float uAwaken;\nuniform vec3 uRuneColor;\nuniform vec3 uTint;\nuniform float uTintStrength;\nuniform float uHighlight;')
      .replace(
        '#include <map_fragment>',
        // One shared model, two factions: keep the texture's light and shade, swap its colour (ADR-023).
        `#include <map_fragment>\n${tint ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (0.3 + 1.2 * dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))), uTintStrength);' : ''}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = max(0.2, roughnessFactor - 0.2 * uAwaken);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
// Side to move: a soft rim of rune light around the silhouette (owner request).
totalEmissiveRadiance += uRuneColor * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.5) * uHighlight;
${cracks ? `{
  vec3 p = vCrObj * 7.0;
  float n = sin(p.x * 2.3 + sin(p.y * 1.7) * 2.0) * sin(p.y * 1.9 + sin(p.z * 2.1) * 2.0) * sin(p.z * 2.5 + p.x * 0.7);
  float crack = smoothstep(0.05, 0.0, abs(n));
  // Awakening spreads the glowing cracks outward from the chest (09 §4).
  float reach = uAwaken * 1.8 - length(vCrObj - vec3(0.0, 0.9, 0.0));
  crack *= smoothstep(0.0, 0.15, reach);
  totalEmissiveRadiance += uRuneColor * (crack * 2.2 + 0.06) * uAwaken;
}` : 'totalEmissiveRadiance += uRuneColor * 0.15 * uAwaken;'}`,
      );
  };
  m.customProgramCacheKey = () => `cr-living-stone-${cracks}-${tint}`;
  return m;
}

/** One set per character (uniforms differ per character; the shader program is shared). */
export function characterMaterials(f: FactionManifest): CharacterMaterials {
  const uniforms: AwakenUniforms = {
    uAwaken: { value: 0 }, uRuneColor: { value: new Color(f.palette.rune) },
    uTint: { value: new Color(f.modelTint.color) }, uTintStrength: { value: f.modelTint.strength },
    uHighlight: { value: 0 },
  };
  const maps = stoneMaps(f.emblem === 'sun' ? 'limestone' : 'basalt');
  const glow = new MeshBasicMaterial({ color: f.palette.rune, toneMapped: false });
  const rune = new Color(f.palette.rune);
  const dim = new Color(f.palette.stoneDeep).lerp(rune, 0.35);
  const bySlot = {
    stone: livingStone({ color: f.palette.stone, map: maps.map, bumpMap: maps.bumpMap, bumpScale: 1.5, roughness: f.stone.roughness, metalness: f.stone.metalness }, uniforms, true),
    deep: livingStone({ color: f.palette.stoneDeep, map: maps.map, bumpMap: maps.bumpMap, bumpScale: 1.5, roughness: Math.min(1, f.stone.roughness + 0.1) }, uniforms, false),
    trim: livingStone({ color: f.palette.trim, roughness: 0.45, metalness: f.stone.trimMetalness }, uniforms, false),
    glow,
  };
  return {
    bySlot,
    uniforms,
    setAwaken: (a) => {
      uniforms.uAwaken.value = a;
      // Dormant eyes are dim embers; awake they burn (HDR, so bloom can pick them up later).
      glow.color.copy(dim).lerp(rune, Math.min(1, a * 1.5)).multiplyScalar(1 + a * 1.5);
    },
  };
}

/**
 * Fade a character (every mesh material under `root`) to `opacity`. Materials are per character, so this
 * never touches other pieces. Transparency is toggled only at the boundary to avoid needless recompiles.
 */
export function setGroupOpacity(root: Object3D, opacity: number) {
  const fading = opacity < 0.999;
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      m.opacity = opacity;
      if (m.transparent !== fading) { m.transparent = fading; m.depthWrite = !fading; m.needsUpdate = true; }
    }
  });
}
