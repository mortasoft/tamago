import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  SHOWER_CALM_TOTAL,
  SHOWER_ENTER,
  SHOWER_SPRAY_END,
  SHOWER_TOTAL,
  ShowerFx,
  showerPhaseAt,
} from "./shower-fx";

describe("shower-fx", () => {
  it("transitions cleanly through enter, spray and dry phases", () => {
    const enter = showerPhaseAt(0.1);
    expect(enter.phase).toBe("enter");
    expect(enter.presence).toBeGreaterThan(0);
    expect(enter.spray).toBe(0);

    const spray = showerPhaseAt((SHOWER_ENTER + SHOWER_SPRAY_END) / 2);
    expect(spray.phase).toBe("spray");
    expect(spray.presence).toBe(1);
    expect(spray.spray).toBe(1);
    expect(spray.puddle).toBeGreaterThan(0.5);

    const dry = showerPhaseAt(SHOWER_TOTAL);
    expect(dry.phase).toBe("dry");
    expect(dry.presence).toBe(0);
    expect(dry.spray).toBe(0);
    expect(dry.puddle).toBe(0);
  });

  it("supports reduced-motion calm timing", () => {
    expect(showerPhaseAt(0.05, true).phase).toBe("enter");
    expect(showerPhaseAt(0.25, true).phase).toBe("spray");
    expect(showerPhaseAt(SHOWER_CALM_TOTAL, true).phase).toBe("dry");
  });

  it("builds a valid 3D shower group and updates without errors", () => {
    const fx = new ShowerFx();
    expect(fx.root).toBeInstanceOf(THREE.Group);
    expect(fx.drops).toBeInstanceOf(THREE.InstancedMesh);
    const info = fx.update(1.0, 0.016, new THREE.Vector3(0.2, 0, 0.1), 1.4, false);
    expect(info.phase).toBe("spray");
    expect(fx.drops.visible).toBe(true);
    expect(fx.head.visible).toBe(true);
  });
});
