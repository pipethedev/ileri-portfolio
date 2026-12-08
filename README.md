# Ileri's portfolio

SvelteKit portfolio with published content served from Sanity on each page request.

## Edit content

Open [Sanity Studio](https://ileri-portfolio.sanity.studio/) and select **Portfolio**.
Edit the existing document and click **Publish**. Reload the website after publishing to see the latest content. Page requests read directly from Sanity without CDN caching; a site rebuild is not needed. Drafts are never read by the public site.

The document contains the profile, portrait, ordered work history and logos, writing links, technology groups, social links, page headings and notes, SEO metadata, opening animation media/captions, and football squad. Reorder list items directly in Studio. The headline supports `*handwritten phrases*`. Stack icon names match `src/lib/icons.ts`; diagram and player animation choices select existing components.

The animation code, decorative vector artwork, interaction controls, and simulated financial data remain in the application. Article entries link to the original articles; their full bodies are not copied.

## Local development

Use Node 24 (see `.nvmrc`).

```sh
npm ci
cp .env.example .env
npm run dev
```

The project ID, dataset, and pinned API version are public configuration. No Sanity token is needed to read this public dataset. Never put a write token in a public environment variable.

```sh
npm run check
npm run build
```

## Brimble deployment

Deploy as a Node/SvelteKit service. Set the three environment variables from `.env.example` in Brimble before building. Use `npm ci` to install, `npm run build` to build, and `npm start` to start. Configure Brimble to route to the application's `PORT` and set `ORIGIN` to the deployed HTTPS URL.

Sanity reads run on the server, so the website does not need Sanity CORS permissions or browser credentials. Publishing content changes does not redeploy the site. Changing build-time environment variables does require a rebuild.

## CMS implementation and recovery

- `src/lib/sanity/query.ts`: GROQ projection for the published `portfolio` document.
- `src/lib/sanity/content-schema.ts`: Yup validation at the CMS boundary.
- `src/lib/content-types.ts`: types inferred from that validation schema.
- `sanity/schema/portfolio.schema`: source for the MCP-managed Sanity schema.
- `sanity/migration/portfolio.json`: original content snapshot before migration.
- `sanity/migration/document.json`: imported document, including Sanity asset references.

The schema and hosted Studio are managed through the Sanity MCP connection. There is no second local Studio configuration to deploy. When changing fields, update the managed schema, the checked-in schema source, the GROQ projection, and validation together. After changing the managed schema, redeploy the hosted Studio with `deploy_studio` so its editor uses the new fields and document titles. Do not deploy a separate CLI schema to the same workspace without explicitly migrating schema ownership first.

Migration snapshots are recovery records, not runtime fallbacks. Do not reimport them over editorial changes. The original static media remains as a backup; the page reads migrated media from Sanity.
