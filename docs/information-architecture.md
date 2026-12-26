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
