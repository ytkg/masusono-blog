import { expect, it } from "vitest"
import { fileName } from "./mediaData"

it("壊れたメディアURLでファイル名を表示できない場合は汎用名を使う", () => {
  expect(fileName("invalid url")).toBe("ファイル")
  expect(fileName("https://example.com/%E3%81%82.png")).toBe("あ.png")
})
