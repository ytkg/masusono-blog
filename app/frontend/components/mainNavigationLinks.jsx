import HomeIcon from "@mui/icons-material/Home"
import AppsIcon from "@mui/icons-material/Apps"
import CollectionsBookmarkIcon from "@mui/icons-material/CollectionsBookmark"
import ArticleIcon from "@mui/icons-material/ArticleOutlined"
import NumbersIcon from "@mui/icons-material/Numbers"
import SearchIcon from "@mui/icons-material/Search"

export const MAIN_NAVIGATION_LINKS = [
  { value: "home", label: "ホーム", href: "/", icon: <HomeIcon /> },
  {
    value: "search",
    label: "検索",
    href: "/search",
    icon: <SearchIcon />,
  },
  { value: "articles", label: "記事", href: "/articles", icon: <ArticleIcon /> },
  {
    value: "authors",
    label: "著者",
    href: "/authors",
    icon: <CollectionsBookmarkIcon />,
  },
  {
    value: "numbers",
    label: "数字",
    href: "/numbers",
    icon: <NumbersIcon />,
  },
  {
    value: "others",
    label: "その他！",
    href: "/others",
    icon: <AppsIcon />,
  },
]
