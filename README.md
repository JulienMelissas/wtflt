# What The Fuck Should I Listen To Right Now?

Put in an artist you like, get told what to fucking listen to. Live at [whatthefuckshouldilistentorightnow.com](https://whatthefuckshouldilistentorightnow.com).

Built with [React Router](https://reactrouter.com), the [Last.fm API](https://www.last.fm/api) and [Cloudflare Pages](https://developers.cloudflare.com/pages/).

## Development

You need Node 22.22 or newer and a Last.fm API key. Last.fm requires a Pro subscription for API keys.

1. Create a `.env` file:

   ```
   LAST_FM_API_KEY=your-key
   ```

2. Install and run:

   ```sh
   npm install
   npm run dev
   ```

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reloading |
| `npm start` | Production build in Cloudflare's local runtime |
| `npm run build` | Production build |
| `npm run typecheck` | Type checks |
| `npm run lint` | Lint |
| `npm test` | Tests |

## Deployment

Cloudflare Pages deploys `main` to the live site, and other branches to preview URLs.

- **Build command:** `npm run build`
- **Build output directory:** `public` (generated, so put static files in `static`)
- **Secret:** `LAST_FM_API_KEY`, for both Production and Preview
