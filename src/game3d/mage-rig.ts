import * as THREE from "three";
import type { AssetSystem } from "./assets";
import { strikes, type Character } from "./model-roster";

// Pose names are the original animation names shipped by the artists.
// Each actor owns a mixer and material instances. Templates keep the shared
// geometry, animation tracks, and textures until the engine shuts down.
export class ModelActor {
  readonly mesh = new THREE.Group();
  private mixer: THREE.AnimationMixer;
  private clips = new Map<string, THREE.AnimationClip>();
  private materials = new Set<THREE.MeshStandardMaterial>();
  private action?: THREE.AnimationAction;
  private active = "";
  private readonly idle: string;
  private readonly walk: string;
  private readonly hit?: string;
  private readonly death: string;
  static load(
    assets: AssetSystem | null | undefined,
    id: Character,
    height: number,
  ) {
    const template = assets?.models.get(id);
    if (
      !template?.skinned ||
      !template.clips.some((c) => c.name === strikes[id]) ||
      !template.clips.some((c) => c.name === "Idle" || c.name === "Flying") ||
      !template.clips.some((c) => ["Death", "Death_A", "Die"].includes(c.name))
    )
      return null;
    const scene = assets?.spawnModel(id);
    if (!scene) return null;
    const scale = height / template.height;
    scene.scale.multiplyScalar(scale);
    scene.position.y -= template.floor * scale;
    return new ModelActor(scene, id, template.clips);
  }
  private constructor(
    scene: THREE.Group,
    readonly id: Character,
    clips: THREE.AnimationClip[],
  ) {
    this.mesh.name = "Character " + id;
    this.mesh.add(scene);
    const copies = new Map<THREE.Material, THREE.Material>();
    const local = (source: THREE.Material) => {
      let m = copies.get(source);
      if (!m) {
        m = source.clone();
        copies.set(source, m);
        if (m instanceof THREE.MeshStandardMaterial) this.materials.add(m);
      }
      return m;
    };
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.material = Array.isArray(o.material)
        ? o.material.map(local)
        : local(o.material);
    });
    this.mixer = new THREE.AnimationMixer(scene);
    for (const clip of clips) this.clips.set(clip.name, clip);
    const find = (...names: string[]) => names.find((n) => this.clips.has(n));
    this.idle = find("Idle", "Flying")!;
    this.walk = find("Running_A", "Run", "Walk") ?? this.idle;
    this.hit = find("Hit_A", "HitReact", "HitRecieve");
    this.death = find("Death_A", "Die", "Death")!;
    this.play(this.idle);
    this.mixer.update(0);
  }
  private play(name: string, duration = 0, restart = false) {
    if (this.active === name && !restart) return;
    const clip = this.clips.get(name);
    if (!clip) return;
    const next = this.mixer.clipAction(clip);
    if (this.action && this.action !== next) this.action.fadeOut(0.08);
    next
      .reset()
      .setEffectiveWeight(1)
      .setEffectiveTimeScale(duration ? clip.duration / duration : 1);
    next.setLoop(
      duration ? THREE.LoopOnce : THREE.LoopRepeat,
      duration ? 1 : Infinity,
    );
    next.clampWhenFinished = !!duration;
    if (this.active && this.action !== next) next.fadeIn(0.08);
    this.action = next.play();
    this.active = name;
  }
  tint(color: number) {
    for (const mat of this.materials) mat.color.setHex(color);
  }
  attack(name = strikes[this.id], duration = 0.4) {
    this.play(name, duration, true);
  }
  hurt() {
    if (this.hit) this.play(this.hit, 0.29);
  }
  die(duration: number) {
    this.play(this.death, duration);
  }
  travel(speed: number) {
    this.play(speed > 0.02 ? this.walk : this.idle);
    if (this.action)
      this.action.timeScale = speed > 0.02 ? Math.max(0.42, speed) : 1;
  }
  update(dt: number) {
    this.mixer.update(dt);
  }
  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.mixer.getRoot());
    const skeletons = new Set<THREE.Skeleton>();
    this.mesh.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) skeletons.add(o.skeleton);
    });
    for (const s of skeletons) s.dispose();
    for (const m of this.materials) m.dispose();
    this.mesh.removeFromParent();
  }
}
