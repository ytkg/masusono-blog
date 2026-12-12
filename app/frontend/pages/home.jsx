import { HEADER_HEIGHT } from "../layouts/pageLayout"
import useHomeTabState from "../features/blog/useHomeTabState"
import useArticleFeedScrollRestoration from "../features/blog/useArticleFeedScrollRestoration"
import useImmediateRemember from "@/shared/hooks/useImmediateRemember"
import { useEffect, useId } from "react"
import Box from "@mui/material/Box"
import Tab from "@mui/material/Tab"
import Tabs from "@mui/material/Tabs"
import { ensureUserIdCookie } from "@/shared/lib/userId"
import { HOME_TABS } from "../features/blog/HomeTabs"
import PageContainer from "../shared/components/PageContainer"
import SeoHead from "../shared/components/SeoHead"

const HOME_TAB_HEIGHT = 38
const compactTabSx = {
  minHeight: HOME_TAB_HEIGHT,
  minWidth: 0,
  px: 0.5,
  py: 0.75,
}

export default function Home({ articles = [], calendarArticle }) {
  const tabsId = useId()
  const { mode, changeMode } = useHomeTabState()
  const { state, stateRef, commit } = useImmediateRemember({}, "home-articles")
  useArticleFeedScrollRestoration({ scrollY: state.scrollY, stateRef, commit })
  const activeTab = HOME_TABS.find((tab) => tab.id === mode)

  useEffect(() => {
    ensureUserIdCookie()
  }, [])

  function handleModeChange(_, nextMode) {
    changeMode(nextMode)
  }

  return (
    <>
      <SeoHead
        title="ホーム"
        description="増田とその仲間たちが、日々の出来事や思ったことを気ままに綴る「増田とその他！」。日常のブログから、気軽に遊べるミニゲームまで。"
        canonicalPath="/"
      />
      <PageContainer id="home" sx={{ pt: 0 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1.5 }}>
          <Box
            sx={{
              position: "sticky",
              top: HEADER_HEIGHT,
              zIndex: (theme) => theme.zIndex.appBar - 1,
              bgcolor: "background.default",
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Tabs
              value={mode}
              onChange={handleModeChange}
              aria-label="トップページの表示切り替え"
              variant="fullWidth"
              sx={{ minHeight: HOME_TAB_HEIGHT }}
            >
              {HOME_TABS.map((tab) => (
                <Tab
                  key={tab.id}
                  id={`${tabsId}-${tab.id}`}
                  aria-controls={`${tabsId}-panel`}
                  label={tab.label}
                  value={tab.id}
                  sx={compactTabSx}
                />
              ))}
            </Tabs>
          </Box>
          <Box
            role="tabpanel"
            id={`${tabsId}-panel`}
            aria-labelledby={`${tabsId}-${mode}`}
            sx={{ pt: mode === "calendar" ? 0.5 : 1, overflowWrap: "anywhere" }}
          >
            {activeTab?.renderContent({ articles, calendarArticle })}
          </Box>
        </Box>
      </PageContainer>
    </>
  )
}
