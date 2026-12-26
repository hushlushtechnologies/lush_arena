# Information architecture

## Player site
| Group | Pages |
| --- | --- |
| Play | `/`, `/games`, `/games/[game]`, `/play/[game]`, `/multiplayer`, `/room/[code]`, `/tournaments` |
| You | `/favourites`, `/recent`, `/leaderboards`, `/achievements`, `/friends`, `/player/[username]` |
| Points and plan | `/wallet`, `/membership` |
| Account | `/settings/[section]`, `/notifications`, `/login`, `/register`, `/verify`, `/forgot` |
| Help and legal | `/help`, `/help/tickets/[id]`, `/page/[page]`, `/legal/[document]` |
| Local only | `/mailbox` |

Arabic pages have the same paths under `/ar`. The sidebar has six main entries (Home, All games, Multiplayer, Tournaments, Leaderboards, Membership), help and settings. Favourites, recent games, achievements, friends and wallet appear after signing in. It collapses to icons, and does so by itself between 768 and 1099 px. Phones have a bottom bar: Menu, Home, All games, Tournaments, Profile.

Categories are a bar on the home page. The choice is kept in the address, for example `/?category=puzzle`.

## Admin portal
A separate site with 42 modules in nine groups: Overview, Finance, Players, Games, Points and membership, Content, Support, Compliance and System. Each person sees only the modules their role allows.

| Place | What it holds |
| --- | --- |
| Side bar, from 1024 px | The nine groups. Each opens at the first of its modules that the person may see |
| Line under the header | The modules of the open group. It scrolls sideways on phones |
| Go to a module, Ctrl K | All allowed modules by group, with a search field. Below 1024 px the menu button opens it |

Every module keeps its own address, for example `/users` or `/audit`. Filters, sorting, page and period are in the address too, for example `/support?f_status=open`.
