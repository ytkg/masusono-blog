import { lazy, Suspense } from "react"
import Box from "@mui/material/Box"
import PageContainer from "../../shared/components/PageContainer"
import PageHeading from "../../shared/components/PageHeading"
import MasusonoAd from "../../shared/components/MasusonoAd"
import SeoHead from "../../shared/components/SeoHead"
import { usePage } from "@inertiajs/react"

const MasudaRunApp = lazy(() => import("../../features/apps/masudaRun/MasudaRunApp"))
const MasudaTatakiApp = lazy(() => import("../../features/apps/masudaTataki/MasudaTatakiApp"))
const MasudaSlotApp = lazy(() => import("../../features/apps/masudaSlot/MasudaSlotApp"))
const GreedApp = lazy(() => import("../../features/apps/greed/GreedApp"))
const SettingsApp = lazy(() => import("../../features/apps/settings/SettingsApp"))
const BookshelfApp = lazy(() => import("../../features/apps/bookshelf/BookshelfApp"))
const AdsApp = lazy(() => import("../../features/apps/ads/AdsApp"))
const AdminApp = lazy(() => import("../../features/apps/admin/AdminApp"))
const TanakaDiaryApp = lazy(() => import("../../features/apps/tanakaDiary/TanakaDiaryApp"))

const OpeningQuizApp = lazy(() => import("../../features/apps/openingQuiz/OpeningQuizApp"))

function OthersAppFallback() {
  return (
    <Box
      aria-hidden="true"
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 1,
        width: 56,
      }}
    >
      <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: "action.hover" }} />
      <Box sx={{ width: 36, height: 12, borderRadius: 1, bgcolor: "action.hover" }} />
    </Box>
  )
}

export default function OthersIndex() {
  const { url } = usePage()

  return (
    <>
      <SeoHead
        title="増田とその他のその他！"
        description="増田とその他！のミニアプリをまとめたページです。"
        canonicalPath="/others"
      />

      <PageContainer id="others">
        <PageHeading>増田とその他のその他！</PageHeading>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(64px, 1fr))",
            columnGap: 1,
            rowGap: 3,
          }}
        >
          <Suspense fallback={<OthersAppFallback />}>
            <MasudaRunApp />
            <MasudaTatakiApp />
            <GreedApp />
            <MasudaSlotApp />
            <BookshelfApp />
            <TanakaDiaryApp />
            <OpeningQuizApp />
            <AdsApp />
            <SettingsApp />
            <AdminApp />
          </Suspense>
        </Box>
        <MasusonoAd placement="others-bottom" refreshKey={url} />
      </PageContainer>
    </>
  )
}
