import { BUTTON_LABELS } from "../lib/constants"

export default function GamePrimaryAction({ state, area, restartCooling, onAction }) {
  return (
    <button
      type="button"
      className="run-control"
      style={area}
      disabled={restartCooling}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.repeat) e.preventDefault()
      }}
      onPointerDown={(e) => {
        if (e.button > 0) return
        e.preventDefault()
        onAction()
      }}
      onClick={(e) => {
        e.preventDefault()
        if (e.detail === 0) onAction()
      }}
    >
      {BUTTON_LABELS[state]}
    </button>
  )
}
