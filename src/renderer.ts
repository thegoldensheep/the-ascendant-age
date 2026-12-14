import Phaser from 'phaser'
import { dx, dy } from './geo'
import type { View } from './view'
// GPU-rendered atlas layers. The detailed heartland fades at the edges and when zooming out.
class Landscape extends Phaser.Scene {
  view!: View
  valley?: Phaser.GameObjects.Image
  detail?: Phaser.GameObjects.Image
  idle?: number
  preload() {
    this.load.image('globe', './globe.webp')
    this.load.image('valley', './valley.webp')
  }
  create() {
    this.add.image(0, 0, 'globe').setDisplaySize(49 * dx, 33 * dy)
    const tex = this.textures.createCanvas('blend', 1536, 1024)!
    const ctx = tex.context
    ctx.drawImage(this.textures.get('valley').getSourceImage() as HTMLImageElement, 0, 0, 1536, 1024)
    ctx.globalCompositeOperation = 'destination-in'
    for (const [x, y] of [
      [1536, 0],
      [0, 1024],
    ]) {
      const grad = ctx.createLinearGradient(0, 0, x, y)
      grad.addColorStop(0, 'transparent')
      grad.addColorStop(0.06, 'black')
      grad.addColorStop(0.94, 'black')
      grad.addColorStop(1, 'transparent')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 1536, 1024)
    }
    tex.refresh()
    this.valley = this.add.image(0, 0, 'blend')
    this.detail = this.add.image(0, 0, 'valley').setDepth(-1)
    this.redraw()
  }
  redraw() {
    const v = this.view
    if (!this.valley || !v) return
    const cam = this.cameras.main
    cam.setZoom((v.z * this.scale.width) / v.w).centerOn(v.x, v.y)
    const m = Math.max(v.w / 1536, v.h / 1024)
    this.detail!.setVisible(false)
    this.valley.setAlpha(Math.max(0, Math.min(1, (v.z - 0.32) / 0.25)))
    const inside = Math.abs(v.x) + v.w / (2 * v.z) <= 768 && Math.abs(v.y) + v.h / (2 * v.z) <= 512
    if (inside && v.z >= m) {
      this.detail!.setDepth(1).setVisible(true)
    }
    // The painted ground only changes when the camera moves. Sleep between gestures.
    clearTimeout(this.idle)
    this.idle = window.setTimeout(() => this.game?.loop.sleep(), 300)
    if (!this.game.loop.running) this.game.loop.wake()
  }
}
export function renderMap(parent: HTMLDivElement, v: View) {
  const scene = new Landscape()
  scene.view = v
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    scene,
    backgroundColor: '#15344b',
    width: v.w,
    height: v.h,
    input: { mouse: false, touch: false, keyboard: false, gamepad: false },
    audio: { noAudio: true },
    disableContextMenu: true,
    banner: false,
    fps: { target: 30 },
    render: { antialias: true },
  })
  return {
    resize(view: View) {
      if (scene.view.w !== view.w || scene.view.h !== view.h) game.scale.resize(view.w, view.h)
      scene.view = view
      scene.redraw()
    },
    destroy() {
      clearTimeout(scene.idle)
      game.loop.wake()
      game.destroy(true)
    },
  }
}
