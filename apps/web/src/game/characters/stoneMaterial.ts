/**
 * Shared living-stone material (09-ANIMATION-SPEC §4): MeshStandardMaterial extended with
 * `uAwaken` (0 dormant → 1 awake: cracks glow in the rune colour, roughness drops) and `uRuneColor`.
 * Cracks are procedural in object space until real rune/crack masks exist.
 */
import { Color, MeshBasicMaterial, Vector4, MeshStandardMaterial, type Mesh, type Object3D } from 'three';
import type { FactionManifest } from '@chess-realms/factions';
import { stoneMaps } from '@/game/board/stoneTexture';
import type { Slot } from './placeholders';

export interface AwakenUniforms {
  uAwaken: { value: number }; uRuneColor: { value: Color };
  /** Team colours for GLB models (ADR-028): x cloth hue (<0 keep), y metal saturation, z brightness, w cloth saturation. */
  uTeam: { value: Vector4 };
  /** Marble statue look (ADR-031): rgb = marble colour, w = amount (0 painted → 1 marble). Trim stays metal. */
  uMarble: { value: Vector4 };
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
    shader.uniforms.uTeam = u.uTeam;
    shader.uniforms.uMarble = u.uMarble;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCrObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrObj = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCrObj;\nuniform float uAwaken;\nuniform vec3 uRuneColor;\nuniform vec4 uTeam;\nuniform vec4 uMarble;\n' + TEAM_GLSL)
      .replace(
        '#include <map_fragment>',
        // One shared model, two teams: keep the painted colours, shift cloth and metal per team (ADR-028).
        `#include <map_fragment>\n${tint ? 'diffuseColor.rgb = crTeamColor(diffuseColor.rgb);' : ''}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = max(0.2, roughnessFactor - 0.2 * uAwaken);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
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

/** HSV helpers + the team recolour: blue cloth → team hue, gold trim saturation scaled, overall value scaled. */
const TEAM_GLSL = `
vec3 crRgb2Hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}
vec3 crHsv2Rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}
float crHueDist(float a, float b) { float d = abs(a - b); return min(d, 1.0 - d); }
vec3 crTeamColor(vec3 rgb) {
  vec3 h = crRgb2Hsv(rgb);
  float coloured = smoothstep(0.12, 0.3, h.y);
  float cloth = smoothstep(0.13, 0.04, crHueDist(h.x, 0.63)) * coloured;
  float metal = smoothstep(0.09, 0.02, crHueDist(h.x, 0.1)) * coloured;
  if (uTeam.x >= 0.0) h.x = mix(h.x, uTeam.x, step(0.5, cloth));
  h.y = min(1.0, h.y * mix(1.0, uTeam.w, cloth));
  h.y *= mix(1.0, uTeam.y, metal);
  h.z = min(1.0, h.z * uTeam.z * (1.0 + 0.15 * (1.0 - uTeam.y) * metal));
  vec3 outc = crHsv2Rgb(h);
  if (uMarble.w > 0.0) {
    // Carved marble: keep the sculpted light and shade, thin wandering veins, metal trim untouched.
    float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
    vec3 p = vCrObj * 5.0;
    float v = abs(sin(p.x * 1.7 + p.y * 2.3 + 3.0 * sin(p.z * 1.9 + sin(p.y * 3.1))));
    float vein = smoothstep(0.9, 1.0, v) * 0.22;
    vec3 stone = uMarble.rgb * (0.6 + 0.7 * sqrt(luma)) * (1.0 - vein);
    // Dark marble keeps less of its trim, so silver doesn't speckle the black stone.
    float keep = 0.35 + 0.65 * smoothstep(0.05, 0.4, dot(uMarble.rgb, vec3(0.299, 0.587, 0.114)));
    outc = mix(outc, stone, uMarble.w * (1.0 - metal * keep));
  }
  return outc;
}
`;

/** One set per character (uniforms differ per character; the shader program is shared). */
export function characterMaterials(f: FactionManifest): CharacterMaterials {
  const uniforms: AwakenUniforms = {
    uAwaken: { value: 0 }, uRuneColor: { value: new Color(f.palette.rune) },
    uTeam: { value: new Vector4(f.modelColors.clothHue ?? -1, f.modelColors.metalSaturation, f.modelColors.brightness, f.modelColors.clothSaturation) },
    uMarble: { value: new Vector4(...new Color(f.modelColors.marble).toArray(), 0) },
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
