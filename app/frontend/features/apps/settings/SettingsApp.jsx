import { useEffect, useState } from "react"
import { ensureUserIdCookie } from "@/shared/lib/userId"
import SettingsSection from "./SettingsSection"
import { useSeasonalLogo, setSeasonalLogoEnabled } from "@/shared/lib/seasonalLogo"
import useDisplayName from "./useDisplayName"
import useWebPushSettings from "./useWebPushSettings"
import { supportingTextSx } from "@/shared/styles/typographyStyles"
import StatusAlert from "@/shared/components/StatusAlert"
import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import SettingsIcon from "@mui/icons-material/Settings"
import Switch from "@mui/material/Switch"
import TextField from "@mui/material/TextField"
import Typography from "@mui/material/Typography"
import AppsDialogLauncher from "../shared/AppsDialogLauncher"
import { useAppLoading } from "../shared/AppsLoadingContext"

const valueSx = { fontWeight: 700, fontSize: "22px" }
const fieldHeight = 40

function SettingsError({ id, children, spacing = 1 }) {
  return (
    <StatusAlert id={id} sx={{ mt: spacing }}>
      {children}
    </StatusAlert>
  )
}

function SettingsSectionError({ message }) {
  if (!message) return null

  return (
    <Box sx={{ mt: -0.25 }}>
      <SettingsError spacing={0}>{message}</SettingsError>
    </Box>
  )
}

function NameSection({
  name,
  draftName,
  isEditing,
  isSaving,
  inputError,
  errorMessage,
  onStartEditing,
  onSave,
  onDraftChange,
}) {
  return (
    <SettingsSection label="表示名">
      <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {isEditing ? (
            <Box>
              <TextField
                label=""
                error={Boolean(inputError)}
                disabled={isSaving}
                placeholder="表示名"
                value={draftName}
                size="small"
                onChange={(event) => onDraftChange(event.target.value)}
                slotProps={{
                  htmlInput: {
                    "aria-label": "表示名",
                    sx: { ...valueSx, py: 0, height: "100%", boxSizing: "border-box" },
                    "aria-describedby": inputError ? "display-name-error" : undefined,
                  },
                }}
                fullWidth
                sx={{ "& .MuiInputBase-root": { height: fieldHeight } }}
              />
              {inputError ? <SettingsError id="display-name-error">{inputError}</SettingsError> : null}
            </Box>
          ) : (
            <Box sx={{ minHeight: fieldHeight, display: "flex", alignItems: "center" }}>
              <Typography variant="h4" sx={{ ...valueSx, overflowWrap: "anywhere" }}>
                {name}
              </Typography>
            </Box>
          )}
        </Box>
        <Box sx={{ flexShrink: 0 }}>
          {isEditing ? (
            <Button variant="contained" size="small" onClick={onSave} disabled={isSaving} sx={{ height: fieldHeight }}>
              {isSaving ? "保存中..." : "保存"}
            </Button>
          ) : (
            <Button variant="outlined" size="small" onClick={onStartEditing} sx={{ height: fieldHeight }}>
              変更
            </Button>
          )}
        </Box>
      </Box>
      <SettingsSectionError message={errorMessage} />
    </SettingsSection>
  )
}

function NotificationsSection({
  state,
  isSaving,
  isLoading,
  canRetry,
  errorMessage,
  onRetry,
  onSubscribe,
  onUnsubscribe,
}) {
  const denied = state.permission === "denied"
  const disabled = !state.supported || denied || isSaving || canRetry
  const description = !state.supported
    ? "このブラウザは通知に対応していません。"
    : denied
      ? "ブラウザのサイト設定から通知を許可してください。"
      : state.subscribed
        ? "新しい記事が公開されたときに通知を受け取ります。"
        : "新しい記事が公開されたときに通知を受け取れます。"

  return (
    <SettingsSection label="新着記事の通知">
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="body2" sx={supportingTextSx}>
            {description}
          </Typography>
        </Box>
        <Switch
          checked={state.subscribed}
          disabled={disabled}
          slotProps={{ input: { "aria-label": "新着記事の通知" } }}
          onChange={state.subscribed ? onUnsubscribe : onSubscribe}
        />
      </Box>
      {isLoading ? (
        <Typography role="status" variant="body2" sx={supportingTextSx}>
          通知設定を確認中...
        </Typography>
      ) : null}
      <SettingsSectionError message={errorMessage} />
      {canRetry ? (
        <Button size="small" onClick={onRetry} sx={{ alignSelf: "flex-start" }}>
          通知設定を再試行
        </Button>
      ) : null}
    </SettingsSection>
  )
}

function SeasonalLogoSection() {
  const enabled = useSeasonalLogo()
  const [errorMessage, setErrorMessage] = useState("")

  function toggleLogo(event) {
    try {
      setSeasonalLogoEnabled(event.target.checked)
      setErrorMessage("")
    } catch {
      setErrorMessage("設定を保存できません。ブラウザのCookie設定を確認してください。")
    }
  }

  return (
    <SettingsSection label="期間限定ロゴ">
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Typography variant="body2" sx={{ ...supportingTextSx, flex: 1 }}>
          期間限定ロゴに切り替えます。
        </Typography>
        <Switch checked={enabled} slotProps={{ input: { "aria-label": "期間限定ロゴ" } }} onChange={toggleLogo} />
      </Box>
      <SettingsSectionError message={errorMessage} />
    </SettingsSection>
  )
}

function BrowserIdDisplay() {
  const [browserId, setBrowserId] = useState("")
  useEffect(() => {
    setBrowserId(ensureUserIdCookie() ?? "")
  }, [])

  return (
    <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: "anywhere", userSelect: "text" }}>
      ユーザーID：{browserId || "IDを保存できません。このブラウザのCookie設定を確認してください。"}
    </Typography>
  )
}

export function SettingsContent({ loadOnMount = false }) {
  const registerLoadingTask = useAppLoading()
  const { name, draftName, isEditing, isSaving, inputError, errorMessage, startEditing, saveName, setDraftName } =
    useDisplayName({ loadOnMount, registerLoadingTask })
  const notifications = useWebPushSettings({ loadOnMount })

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <NameSection
        name={name}
        draftName={draftName}
        isEditing={isEditing}
        isSaving={isSaving}
        inputError={inputError}
        errorMessage={errorMessage}
        onStartEditing={startEditing}
        onSave={saveName}
        onDraftChange={setDraftName}
      />
      <NotificationsSection
        state={notifications.state}
        isSaving={notifications.isSaving}
        isLoading={notifications.isLoading}
        canRetry={notifications.canRetry}
        onRetry={notifications.retry}
        errorMessage={notifications.errorMessage}
        onSubscribe={notifications.subscribe}
        onUnsubscribe={notifications.unsubscribe}
      />
      <SeasonalLogoSection />
      <BrowserIdDisplay />
    </Box>
  )
}

export default function SettingsApp() {
  return (
    <AppsDialogLauncher title="設定" launcherLabel="設定" buttonAriaLabel="設定を開く" buttonIcon={<SettingsIcon />}>
      <SettingsContent loadOnMount />
    </AppsDialogLauncher>
  )
}
