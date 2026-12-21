# Coup Sûr

A recipe app for iPhone. Take a photo of a recipe card or an infographic, and Claude reads it: title, ingredients, steps, and the photos inside the image are cut out and saved with the recipe.

The project has two parts:

| Folder | What it is | Stack |
| ------ | ---------- | ----- |
| [`api/`](api/) | REST API that reads recipe images with Claude and stores recipes | Node.js, Express, Anthropic SDK, Supabase, sharp |
| [`app/`](app/) | Mobile app that lists, shows and adds recipes | React Native 0.88, TypeScript, React Navigation |

```
┌──────────────┐   HTTPS / JSON    ┌──────────────┐   images   ┌──────────────┐
│  app/ (iOS)  │ ────────────────▶ │  api/        │ ─────────▶ │  Claude      │
│ React Native │ ◀──────────────── │  Express     │ ◀───────── │  (Anthropic) │
└──────────────┘                   └──────┬───────┘   recipe   └──────────────┘
                                          │
                                          ▼
                                   ┌──────────────┐
                                   │  Supabase    │
                                   │  table +     │
                                   │  storage     │
                                   └──────────────┘
```

## Requirements

- Node.js 22.11 or later
- macOS with Xcode, to build the iOS app
- An [Anthropic API key](https://console.anthropic.com/)
- A [Supabase](https://supabase.com/) project with:
  - a `recipes` table (see [Data model](#data-model))
  - a **public** storage bucket named `recipe_photo`

## Getting started

### 1. Start the API

```bash
cd api
npm install
```

Create `api/.env`:

```
ANTHROPIC_API_KEY=your-anthropic-key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key
```

```bash
npm run dev    # restarts on code changes (nodemon)
# or
npm start
```

The API listens on `http://localhost:3000`. Interactive docs are at `http://localhost:3000/api-docs`.

### 2. Start the app

```bash
cd app
npm install
```

Create `app/.env` with the URL of the API:

```
API_URL=http://localhost:3000
```

`localhost` works in the iOS simulator. On a real iPhone, use your Mac's IP address on the local network, or a public HTTPS URL.

```bash
npm start          # Metro, the JavaScript bundler
npm run ios        # in a second terminal: build and open the app in the simulator
```

> `API_URL` is read when the JavaScript is bundled, not at run time. After changing `.env`, restart Metro with `npm start -- --reset-cache`.

## API endpoints

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/` | Health check |
| POST | `/upload-image` | Read a recipe image with Claude, save the recipe and its photos. Send the image as `multipart/form-data` in a field named `file` (JPEG, PNG, GIF or WebP). Returns `{ recipe }`. |
| GET | `/recipes` | List all recipes. Returns an array. |
| GET | `/recipes/:id` | Get one recipe. Returns `{ recipe }`. |
| PATCH | `/recipes/:id` | Update `title`, `description`, `ingredients` or `instructions`. Returns `{ recipe }`. |
| PATCH | `/recipes/:id/:section/:position` | Update one ingredient or one step. `section` is `ingredients` or `instructions`, `position` starts at 1. Returns `{ recipe }`. |
| DELETE | `/recipes/:id` | Delete a recipe and its images. Returns `{ recipe }`. |
| GET | `/api-docs` | Swagger UI |

Errors are returned as `{ "error": "message" }` with a 4xx or 5xx status.

### How an image becomes a recipe

1. The server resizes the image to the size Claude works with, so the coordinates Claude returns match the image exactly.
2. Claude returns the recipe as structured JSON (in French), plus a bounding box for the main photo, each ingredient photo and each step photo.
3. The server crops each box, uploads the crops to the `recipe_photo` bucket, and stores their public URLs in the recipe.
4. The recipe is inserted in the `recipes` table and returned.

See [`api/README.md`](api/README.md) for more detail on the image pipeline.

## Data model

Table `recipes`:

| Column | Type | Notes |
| ------ | ---- | ----- |
| `id` | integer | Primary key |
| `title` | text | |
| `description` | text | |
| `thumbnail_url` | text, nullable | Main photo |
| `ingredients` | jsonb | `[{ quantity, mesure, name, image_url }]` |
| `instructions` | jsonb | `[{ step, text, image_url }]` |

The TypeScript types used by the app are in [`app/src/api/types.ts`](app/src/api/types.ts).

## App structure

```
app/src/
├── api/            # request() helper, endpoint paths, shared types
├── services/       # one function per API call (getRecipes, getRecipe…)
├── hooks/          # useApi: loading, error and data state for an API call
├── navigation/     # route and parameter types
├── screen/         # Recipes, Recipe detail, New recipe
├── components/     # RecipeCard, FloatingTabBar
├── constant/       # Colors and typography of the design system
└── assets/fonts/   # Young Serif and Nunito Sans (SIL Open Font License)
```

### Design system

- **Colors** are in [`app/src/constant/colors.ts`](app/src/constant/colors.ts) (`braise`, `encre`, `fond`…).
- **Typography** is in [`app/src/constant/fonts.ts`](app/src/constant/fonts.ts):
  - **Young Serif** for titles and recipe names;
  - **Nunito Sans** for everything else, with one font file per weight (400 to 800);
  - ready-made text styles in `TEXT_STYLES` (`titreEcran`, `titreFiche`, `corps`…).

  Pick a weight with `fontFamily` (for example `FONTS.texteBold`), not with `fontWeight`.

### Adding a font

Put the `.ttf` file in `app/src/assets/fonts/`, then run:

```bash
cd app
npx react-native-asset
```

This registers the font in the iOS project and copies it to Android. Rebuild the app afterwards.

## Troubleshooting

**`xcodebuild: error: Could not resolve package dependencies … does not contain a binary artifact`**

The iOS project uses React Native's prebuilt frameworks through Swift Package Manager. They are stored in `~/Library/Caches/ReactNative/`, which macOS can clear. Download them again:

```bash
cd app/ios
node ../node_modules/react-native/scripts/setup-apple-spm.js download
```

**The launch screen does not change**

iOS caches the launch screen. Delete the app from the simulator or the device, then run it again.

## Status

Work in progress. Before an App Store release:

- [ ] Host the API on a server with a fixed HTTPS URL
- [ ] Protect the API: it has no authentication, so anyone who finds its URL can edit or delete recipes, or call Claude at the owner's expense
- [ ] Decide between a personal app (TestFlight) and a public app (user accounts, one recipe list per user)
- [ ] New recipe screen: pick a photo from the library or the camera and send it to `/upload-image`
- [ ] Favorites, cook mode, recipe menu
- [ ] Tell users that their photos are sent to an AI service, and ask for consent
