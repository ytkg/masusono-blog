import EditNoteIcon from "@mui/icons-material/EditNote"
import Typography from "@mui/material/Typography"
import AppsDialogLauncher from "../shared/AppsDialogLauncher"

export default function TanakaDiaryApp() {
  return (
    <AppsDialogLauncher
      title="田中の日記帳"
      launcherLabel="田中の日記"
      buttonAriaLabel="田中の日記帳を開く"
      buttonIcon={<EditNoteIcon />}
      contentSx={{ display: "grid", placeItems: "center" }}
    >
      <Typography>乞うご期待！</Typography>
    </AppsDialogLauncher>
  )
}
