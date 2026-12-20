// Copyright (c) 2021-2026 Littleton Robotics
// http://github.com/Mechanical-Advantage
//
// Use of this source code is governed by a BSD
// license that can be found in the LICENSE file
// at the root directory of this project.

export interface TouchGestureCallbacks {
  /** Called for single-finger drags with the finger delta (CSS pixels). */
  onPan?: (dx: number, dy: number, x: number, y: number) => void;
  /** Called for two-finger pinches with the incremental scale and pinch center. */
  onPinch?: (scale: number, centerX: number, centerY: number) => void;
  /** Called for taps that did not turn into a drag or pinch. */
  onTap?: (x: number, y: number) => void;
  /** Whether pinch gestures should zoom. */
  isPinchEnabled?: () => boolean;
}

/**
 * Small touch gesture handler for panning and pinching surfaces inside the
 * Android WebView. It lets the app keep its mouse and scroll-wheel paths intact
 * while providing direct touch panning and two-finger zoom.
 */
export default class TouchGestures {
  private callbacks: TouchGestureCallbacks;

  private tracking = false;
  private pinching = false;
  private moved = false;
  private didPinch = false;
  private startX = 0;
  private startY = 0;
  private startTime = 0;
  private lastX = 0;
  private lastY = 0;
  private lastPinchDistance = 0;

  constructor(element: HTMLElement, callbacks: TouchGestureCallbacks) {
    this.callbacks = callbacks;

    element.addEventListener("touchstart", (event) => this.onTouchStart(event), { passive: true });
    element.addEventListener("touchmove", (event) => this.onTouchMove(event), { passive: false });
    element.addEventListener("touchend", (event) => this.onTouchEnd(event));
    element.addEventListener("touchcancel", () => this.reset());
  }

  private onTouchStart(event: TouchEvent) {
    if (event.touches.length >= 2) {
      this.pinching = true;
      this.tracking = false;
      this.didPinch = true;
      this.lastPinchDistance = this.getTouchDistance(event);
      return;
    }
    if (event.touches.length === 1) {
      let touch = event.touches[0];
      this.tracking = true;
      this.pinching = false;
      this.startX = touch.clientX;
      this.startY = touch.clientY;
      this.lastX = touch.clientX;
      this.lastY = touch.clientY;
      this.startTime = Date.now();
      if (!this.didPinch) this.moved = false;
    }
  }

  private onTouchMove(event: TouchEvent) {
    if (event.touches.length >= 2) {
      event.preventDefault();
      if (!this.pinching) {
        this.pinching = true;
        this.tracking = false;
        this.didPinch = true;
        this.lastPinchDistance = this.getTouchDistance(event);
        return;
      }
      let distance = this.getTouchDistance(event);
      if (distance > 0 && this.lastPinchDistance > 0) {
        let scale = distance / this.lastPinchDistance;
        // Clamp per-event scale so a jump in touch sampling cannot cause a huge zoom.
        scale = Math.max(0.75, Math.min(1.33, scale));
        if (Math.abs(scale - 1) > 0.0005 && (this.callbacks.isPinchEnabled?.() ?? true)) {
          let touch0 = event.touches[0];
          let touch1 = event.touches[1];
          this.callbacks.onPinch?.(scale, (touch0.clientX + touch1.clientX) / 2, (touch0.clientY + touch1.clientY) / 2);
        }
      }
      this.lastPinchDistance = distance;
      return;
    }

    if (event.touches.length !== 1 || !this.tracking || this.pinching) return;
    event.preventDefault();
    let touch = event.touches[0];
    let dx = touch.clientX - this.lastX;
    let dy = touch.clientY - this.lastY;
    if (!this.moved && Math.hypot(touch.clientX - this.startX, touch.clientY - this.startY) > 4) {
      this.moved = true;
    }
    if (this.moved) {
      this.callbacks.onPan?.(dx, dy, touch.clientX, touch.clientY);
    }
    this.lastX = touch.clientX;
    this.lastY = touch.clientY;
  }

  private onTouchEnd(event: TouchEvent) {
    if (event.touches.length === 0) {
      if (this.tracking && !this.didPinch && !this.moved && Date.now() - this.startTime < 600) {
        this.callbacks.onTap?.(this.lastX, this.lastY);
      }
      this.reset();
      return;
    }

    // One finger remains after a pinch: continue tracking it without triggering a tap.
    if (event.touches.length === 1) {
      let touch = event.touches[0];
      this.tracking = true;
      this.pinching = false;
      this.moved = true;
      this.startX = touch.clientX;
      this.startY = touch.clientY;
      this.lastX = touch.clientX;
      this.lastY = touch.clientY;
    }
  }

  private reset() {
    this.tracking = false;
    this.pinching = false;
    this.moved = false;
    this.didPinch = false;
    this.lastPinchDistance = 0;
  }

  private getTouchDistance(event: TouchEvent) {
    let touch0 = event.touches[0];
    let touch1 = event.touches[1];
    return Math.hypot(touch0.clientX - touch1.clientX, touch0.clientY - touch1.clientY);
  }
}
