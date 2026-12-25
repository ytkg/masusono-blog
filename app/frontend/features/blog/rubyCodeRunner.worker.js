import { File, OpenFile, PreopenDirectory, WASI } from "@bjorn3/browser_wasi_shim"
import rubyWasmUrl from "@ruby/4.0-wasm-wasi/dist/ruby+stdlib.wasm?url"
import { RubyVM, consolePrinter } from "@ruby/wasm-wasi"

let rubyModulePromise
const OUTPUT_LIMIT_BYTES = 64 * 1024

function rubyModule() {
  rubyModulePromise ??= fetch(rubyWasmUrl)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Ruby WASM の読み込みに失敗しました: ${response.status}`)
      }

      return response.arrayBuffer()
    })
    .then((bytes) => WebAssembly.compile(bytes))

  return rubyModulePromise
}

function createWasi() {
  const fds = [
    new OpenFile(new File([])),
    new OpenFile(new File([])),
    new OpenFile(new File([])),
    new PreopenDirectory("/", new Map()),
  ]

  return new WASI([], [], fds, { debug: false })
}

function formatError(error) {
  return error instanceof Error ? error.message : String(error)
}

async function executeRuby(code) {
  const output = { stdout: "", stderr: "" }
  const encoder = new TextEncoder()
  const buffer = new Uint8Array(OUTPUT_LIMIT_BYTES)
  let outputBytes = 0
  const appendOutput = (stream, text) => {
    if (output.outputTruncated) return
    // encodeInto keeps whole UTF-8 characters without allocating a copy of oversized output.
    const { read, written } = encoder.encodeInto(text, buffer.subarray(outputBytes))
    output[stream] += text.slice(0, read)
    outputBytes += written
    if (read < text.length) output.outputTruncated = true
  }
  const wasi = createWasi()
  const printer = consolePrinter({
    stdout: (text) => appendOutput("stdout", text),
    stderr: (text) => appendOutput("stderr", text),
  })

  try {
    const { vm } = await RubyVM.instantiateModule({
      module: await rubyModule(),
      wasip1: wasi,
      addToImports: (imports) => {
        printer.addToImports(imports)
      },
      setMemory: (memory) => {
        printer.setMemory(memory)
      },
    })

    vm.eval(code)

    return output
  } catch (error) {
    return { error: formatError(error), ...output }
  }
}

self.addEventListener("message", async (event) => {
  const code = String(event.data?.code ?? "")
  const result = await executeRuby(code)

  self.postMessage(result)
})
