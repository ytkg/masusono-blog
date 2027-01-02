import { describe, expect, it } from "vitest"
import { buildCodeBlockDataFromElement } from "./codeBlockData"

function buildCodeBlockDataFromHtml(html) {
  const document = new DOMParser().parseFromString(html, "text/html")
  return buildCodeBlockDataFromElement(document.body.querySelector("pre > code"))
}

describe("buildCodeBlockDataFromElement", () => {
  it("language- 接頭辞から Prism 用の言語設定を返す", () => {
    expect(buildCodeBlockDataFromHtml('<pre><code class="language-js">const value = 1</code></pre>')).toEqual({
      code: "const value = 1",
      languageKey: "js",
      languageLabel: "JavaScript",
      prismLanguage: "javascript",
    })
  })

  it("lang- 接頭辞と既知のクラス名を解決する", () => {
    expect(buildCodeBlockDataFromHtml('<pre><code class="lang-ruby">puts :hello</code></pre>')).toMatchObject({
      languageKey: "ruby",
      languageLabel: "Ruby",
      prismLanguage: "ruby",
    })
    expect(
      buildCodeBlockDataFromHtml('<pre><code class="typescript">const value: string = "ok"</code></pre>'),
    ).toMatchObject({
      languageKey: "typescript",
      languageLabel: "TypeScript",
      prismLanguage: "typescript",
    })
  })

  it("未知の言語は元の言語名を保つ", () => {
    expect(buildCodeBlockDataFromHtml('<pre><code class="language-kotlin">fun main() {}</code></pre>')).toEqual({
      code: "fun main() {}",
      languageKey: "kotlin",
      languageLabel: "kotlin",
      prismLanguage: "kotlin",
    })
  })

  it("言語指定またはコードブロックがない場合はundefinedを返す", () => {
    expect(buildCodeBlockDataFromHtml("<pre><code>puts :hello</code></pre>")).toBeUndefined()
    expect(buildCodeBlockDataFromHtml("<p>本文</p>")).toBeUndefined()
  })
})

it.each(["constructor", "toString", "__proto__"])("does not infer language from inherited class %s", (name) => {
  expect(buildCodeBlockDataFromHtml(`<pre><code class="${name}">code</code></pre>`)).toBeUndefined()
  expect(buildCodeBlockDataFromHtml(`<pre><code class="language-${name}">code</code></pre>`)).toMatchObject({
    languageLabel: name,
    prismLanguage: name.toLowerCase(),
  })
})

it.each(["ruby", "RUBY", "lang-Ruby", "LANGUAGE-Ruby"])("認識した言語を本文でも装飾できる: %s", (language) => {
  const html = `<pre><code class = "${language}">puts 1</code></pre>`
  expect(buildCodeBlockDataFromHtml(html)).toMatchObject({ languageKey: "ruby", languageLabel: "Ruby" })
})

it.each([
  ["# explanation<br>  puts &quot;ok&quot;", '# explanation\n  puts "ok"'],
  ["<span>first<br><br>\tsecond</span><br>", "first\n\n\tsecond\n"],
  ["first\n  second", "first\n  second"],
])("preserves explicit code line breaks and indentation: %s", (content, code) => {
  const html = `<pre><code class="language-ruby">${content}</code></pre>`
  expect(buildCodeBlockDataFromHtml(html)?.code).toBe(code)
})

it("reads br without changing the original element", () => {
  const element = document.createElement("code")
  element.className = "language-js"
  element.innerHTML = "first<br><span>second</span>"
  expect(buildCodeBlockDataFromElement(element)?.code).toBe("first\nsecond")
  expect(element.innerHTML).toBe("first<br><span>second</span>")
})
