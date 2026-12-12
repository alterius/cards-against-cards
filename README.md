# cards-against-cards

The official Cards Against Humanity decks as JSON files: every black and white card, with ids that never change, ready for anyone building a game to use.

## What belongs here

Only official decks published by Cards Against Humanity LLC. Fan-made, third-party and custom decks don't belong here, and pull requests adding them will be closed.

Corrections are very welcome: a card that doesn't match the printed card, an official card or deck that's missing, or a picture card's description.

## What's here

| Path | What it holds |
|---|---|
| `decks/` | One file per deck, named after the deck's id, like `decks/red-box.json`. A deck's pictures go in a folder of the same name, like `decks/picture-card-pack-1/`. |
| `schema/deck.schema.json` | The deck format, as a [JSON Schema](https://json-schema.org/) |
| `tests/` | The checks that run on every pull request |

## The deck format

```json
{
  "$schema": "../schema/deck.schema.json",
  "id": "red-box",
  "name": "Red Box Expansion Pack",
  "type": "expansion",
  "black": [
    { "id": "grg8zs9z", "text": "_ would be woefully incomplete without _.", "pick": 2, "draw": 0 }
  ],
  "white": [
    { "id": "530mv7pz", "text": "24-hour media coverage." }
  ]
}
```

- `type` is `base` for a deck you can play on its own, or `expansion` for one you add to a base deck.
- Black cards are questions. Each blank is written `_`. `pick` is how many white cards each player plays, and `draw` is how many extra white cards each player is dealt first. A card printed DRAW 2, PICK 3 is `"pick": 3, "draw": 2`.
- A picture card has an `image`, with `alt` text describing the picture for players who can't see it:

  ```json
  { "id": "z35jdycw", "text": "This cowboy.", "image": { "file": "z35jdycw.jpg", "alt": "A shirtless, muscular man in a cowboy hat and jeans." } }
  ```

- Card and deck ids are permanent, and nothing is ever deleted. A card that's no longer wanted is marked `"retired": true`.

The schema has the full rules. Editors that understand JSON Schema, such as VS Code, check deck files and suggest properties as you type.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Cards Against Humanity is by Cards Against Humanity LLC. Its cards are shared under the [Creative Commons BY-NC-SA 2.0](https://creativecommons.org/licenses/by-nc-sa/2.0/) licence, and this repository is shared under the same licence. See [LICENSE](LICENSE).

This project isn't affiliated with or endorsed by Cards Against Humanity LLC.
