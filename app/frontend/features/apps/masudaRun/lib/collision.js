import { CHAR_H } from "./constants"
import { drawObstacles, drawPlayer, obstacleBounds } from "./render"
import { rectsIntersect } from "./world"

// Use game pixels, independent of screen size and DPR. Ignore faint antialiasing at the edges.
const MIN_ALPHA = 64

export function createCollisionTest() {
  let ctx
  return (player, obstacle, images, time) => {
    const { x, y, w, h } = obstacleBounds(obstacle, images)
    const center = player.x + player.w / 2
    // A full character height on either side covers outstretched limbs and every rotation.
    if (x > center + CHAR_H || x + w < center - CHAR_H) return false

    if (ctx === undefined) ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
    if (!ctx) {
      return rectsIntersect(player.x, player.y, player.w, player.h, obstacle.x, obstacle.y, obstacle.w, obstacle.h)
    }

    const left = Math.floor(x)
    const top = Math.floor(y)
    const width = Math.ceil(x + w) - left
    const height = Math.ceil(y + h) - top
    if (ctx.canvas.width < width) ctx.canvas.width = width
    if (ctx.canvas.height < height) ctx.canvas.height = height
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    ctx.translate(-left, -top)
    drawPlayer(ctx, player, images, time)
    // Only the intersection of the two sprites survives. No shadows, dust or spin effects.
    ctx.globalCompositeOperation = "source-in"
    drawObstacles(ctx, [obstacle], images)
    ctx.restore()

    const { data } = ctx.getImageData(0, 0, width, height)
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] >= MIN_ALPHA) return true
    }
    return false
  }
}
