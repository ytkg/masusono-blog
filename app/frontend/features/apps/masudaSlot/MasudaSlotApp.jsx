import { useState } from "react"
import CasinoIcon from "@mui/icons-material/Casino"
import AppsDialogLauncher from "../shared/AppsDialogLauncher"
import { loadImage } from "../shared/loadImage"
import cabinet from "./assets/cabinet.jpg"
import hall from "./assets/hall.jpg"
import reels from "./assets/reels.jpg"
import MasudaSlotGame from "./MasudaSlotGame"

export default function MasudaSlotApp() {
  const [session, setSession] = useState(0)
  return (
    <AppsDialogLauncher
      edgeToEdge
      title="増田スロット"
      launcherLabel="スロット"
      buttonAriaLabel="スロットを開く"
      buttonIcon={<CasinoIcon />}
      contentSx={{ display: "flex", flex: 1, minHeight: 0, overflow: "hidden" }}
      onOpen={() => Promise.all([cabinet, hall, reels].map((src) => loadImage(src)))}
      onClose={() => setSession((value) => value + 1)}
    >
      <MasudaSlotGame key={session} />
    </AppsDialogLauncher>
  )
}
