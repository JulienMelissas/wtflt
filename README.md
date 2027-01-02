# What The Fuck Should I Listen To Right Now?

Put in an artist you like, get told what to fucking listen to. Live at [whatthefuckshouldilistentorightnow.com](https://whatthefuckshouldilistentorightnow.com).

Built with [React Router](https://reactrouter.com), the [Last.fm API](https://www.last.fm/api) and [Cloudflare Pages](https://developers.cloudflare.com/pages/).

## Development

You need Node 22.22+ and a [Last.fm API key](https://www.last.fm/api/account/create), which requires Last.fm Pro.

```sh
echo "LAST_FM_API_KEY=your-key" > .env
npm install
npm run dev
```

Before pushing, run `npm run lint`, `npm run typecheck` and `npm test`. To try the production build locally, run `npm start`.

## Deployment

Cloudflare Pages deploys `main` to the live site and other branches to preview URLs. It runs `npm run build`, serves `public`, and needs `LAST_FM_API_KEY` set for Production and Preview.

Searches are saved to a [D1](https://developers.cloudflare.com/d1/) database, bound as `DB` in Production only. The table is in `schema.sql`. To see the top artists from the last 30 days, run this in the D1 console:

```sql
SELECT artist, COUNT(*) AS searches FROM searches
WHERE searched_at > datetime('now', '-30 days')
GROUP BY artist ORDER BY searches DESC LIMIT 20;
```

`public` is generated, so put static files in `static`.
