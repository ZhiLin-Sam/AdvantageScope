// Copyright (c) 2021-2026 Littleton Robotics
// http://github.com/Mechanical-Advantage
//
// Use of this source code is governed by a BSD
// license that can be found in the LICENSE file
// at the root directory of this project.

import Preferences from "../shared/Preferences";

export type AndroidLayoutMode = "drawer" | "docked";

export interface AndroidLayoutState {
  layout: AndroidLayoutMode;
  compactHeight: boolean;
  uiScale: "auto" | "90" | "100" | "110" | "120";
}

/**
 * Chooses the Android workspace layout from the current window size and the
 * Android-specific preferences. Layout is expressed as CSS classes so the
 * regular desktop and browser builds are unaffected.
 */
export default class AndroidLayout {
  private preferences: Preferences | null = null;
  private state: AndroidLayoutState | null = null;
  private updateTimer: number | null = null;

  constructor() {
    window.addEventListener("resize", () => this.scheduleUpdate());
    window.addEventListener("orientationchange", () => this.scheduleUpdate());
    this.update();
  }

  setPreferences(preferences: Preferences) {
    this.preferences = preferences;
    this.update();
  }

  private scheduleUpdate() {
    if (this.updateTimer !== null) window.clearTimeout(this.updateTimer);
    this.updateTimer = window.setTimeout(() => {
      this.updateTimer = null;
      this.update();
    }, 80);
  }

  private update() {
    let width = window.innerWidth;
    let height = window.innerHeight;

    let navigation = this.preferences?.androidNavigation ?? "auto";
    let layout: AndroidLayoutMode;
    if (navigation === "drawer" || navigation === "docked") {
      layout = navigation;
    } else {
      layout = width < 700 || height < 520 ? "drawer" : "docked";
    }

    let compactHeight = (this.preferences?.androidCompactLandscape ?? true) && height < 520;
    let uiScale = this.preferences?.androidUiScale ?? "auto";
    let nextState: AndroidLayoutState = { layout, compactHeight, uiScale };

    let root = document.documentElement;
    root.classList.toggle("android-layout-drawer", layout === "drawer");
    root.classList.toggle("android-layout-docked", layout === "docked");
    root.classList.toggle("android-compact-height", compactHeight);
    for (let scale of ["90", "100", "110", "120"]) {
      root.classList.toggle("android-ui-scale-" + scale, uiScale === scale);
    }

    this.state = nextState;
    window.dispatchEvent(new CustomEvent("android-layout-change", { detail: nextState }));
  }
}
