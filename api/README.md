# My Recipe API

A small Express API that uses Claude to answer cooking questions and to read recipe images. Send it a photo of a dish and it returns the recipe as structured JSON (in French), along with the position of every photo found in the image.

## Features

- **Ask Claude**: send a free-text question and get a text answer.
- **Read a recipe image**: upload an image and get back a structured recipe (title, description, ingredients, steps).
- **Locate photos in an image**: Claude returns a bounding box for each photo in the image, and the server draws those boxes on the image so you can check them visually.
- **Interactive docs**: Swagger UI at `/api-docs`.

## Requirements

- Node.js 22 or later
- An Anthropic API key

## Getting started

```bash
npm install
```

Create a `.env` file at the root of the project:

```
ANTHROPIC_API_KEY=your-api-key
```

Start the server:

```bash
npm start      # plain node
npm run dev    # with nodemon, restarts on code changes
```

The server listens on `http://localhost:3000`.

## Endpoints

| Method | Path            | Description                                  |
| ------ | --------------- | -------------------------------------------- |
| GET    | `/`             | Health check, returns a welcome message      |
| POST   | `/ask-claude`   | Ask Claude a question                        |
| POST   | `/upload-image` | Upload an image and get the recipe and boxes |
| GET    | `/api-docs`     | Swagger UI                                   |

### `POST /ask-claude`

```bash
curl -X POST http://localhost:3000/ask-claude \
  -H "Content-Type: application/json" \
  -d '{"question": "Give me a pancake recipe"}'
```

```json
{ "answer": "..." }
```

### `POST /upload-image`

Send the image as `multipart/form-data` in a field named `file`. Accepted types: JPEG, PNG, GIF and WebP.

```bash
curl -X POST http://localhost:3000/upload-image \
  -F "file=@/path/to/dish.jpg"
```

```json
{
  "answer": {
    "error": null,
    "titre": "Crêpes",
    "description": "...",
    "ingredients": [{ "quantity": 250, "mesure": "g", "name": "farine" }],
    "instructions": [{ "step": 1, "text": "..." }],
    "photos": [
      { "label": "A stack of crêpes", "x": 120, "y": 80, "width": 400, "height": 300 }
    ]
  }
}
```

If the image does not show a dish, `error` contains a message and the other fields are empty.

## How the image pipeline works

1. **Resize before sending.** The server computes the size Claude would use for the image (`resize.js`, `resizedSize`) and resizes the image to that size with [sharp](https://sharp.pixelplumbing.com/). This way the server knows exactly which image Claude sees.
2. **Never let the API resize silently.** The image block is sent with `transformations: { oversized_image: "error" }`. If the image is still too large, the API returns a 400 error instead of scaling it down without saying so. The coordinates Claude returns therefore always match the image that was sent.
3. **Ask for structured output.** The request uses a JSON schema (`output_config.format`), so Claude returns the recipe and a `photos` array. The prompt includes the image size and asks for pixel coordinates, where `x` and `y` are the top-left corner of each box.
4. **Draw the boxes.** The server builds an SVG with one red `<rect>` per photo, places it over the resized image with `sharp().composite()`, and saves the result as `debug-rectangles.png` at the root of the project. Open this file to check that every box surrounds the right photo. It is overwritten on each request.

> Coordinates are relative to the **resized** image. To use them on the original image, scale them by `originalWidth / resizedWidth` and `originalHeight / resizedHeight`.

## Project structure

```
.
├── index.js       # Express server and routes
├── antropic.js    # Claude calls: sendMessage and readImage
├── resize.js      # Computes the size Claude resizes an image to
├── swagger.json   # OpenAPI spec served at /api-docs
└── .env           # ANTHROPIC_API_KEY (not committed)
```

## Errors

| Status | When                                                                |
| ------ | ------------------------------------------------------------------- |
| 400    | Missing `question`, no file uploaded, or unsupported image type     |
| 429    | Anthropic rate limit reached                                        |
| 4xx/5xx| Error returned by the Anthropic API (status passed through)         |
| 500    | Unexpected error                                                    |
