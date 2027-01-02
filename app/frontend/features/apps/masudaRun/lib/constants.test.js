import { describe, expect, it } from "vitest"
import { CHAR_H, CHAR_W, HIT_H, HIT_W, HIGH_SCORE_KEY, RESTART_DELAY_MS } from "./constants"

describe("Masuda Run constants", () => {
  it("当たり判定は正の寸法でキャラクターより小さい", () => {
    expect(HIT_W).toBeGreaterThan(0)
    expect(HIT_H).toBeGreaterThan(0)
    expect(HIT_W).toBeLessThan(CHAR_W)
    expect(HIT_H).toBeLessThan(CHAR_H)
  })

  it("永続化キーと再開待機時間を定義する", () => {
    expect(HIGH_SCORE_KEY).toBe("masudarun_highscore")
    expect(RESTART_DELAY_MS).toBeGreaterThan(0)
  })
})
