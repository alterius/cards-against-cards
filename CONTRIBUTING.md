# Contributing

Thanks for helping keep these decks accurate.

## What belongs here

Only official decks published by Cards Against Humanity LLC. Fan-made, third-party and custom decks don't belong here, and pull requests adding them will be closed.

Welcome changes:

- fixing a card that doesn't match the printed card
- adding an official card or deck that's missing
- adding a picture, or improving a picture's description

## How it works

You don't need to install anything. Edit the deck files on GitHub or in your own editor, then open a pull request. Checks run on every pull request and explain anything that needs fixing.

If you edit in VS Code, it checks deck files as you type and suggests the properties a card can have.

## Editing a card

Change its `text`, and leave its `id` alone.

- Write each blank as a single `_`.
- A black card's `pick` is the number of blanks. A question with no blanks is `"pick": 1`, unless the card says otherwise. "Make a haiku.", for example, is printed PICK 3.
- A black card's `draw` is the number of extra cards printed on it, like DRAW 2. Most cards are `"draw": 0`.
- Keep the text to one line of plain text, as printed on the card.

A card's id never changes, and a card never moves between black and white.

## Removing a card

Don't delete it. Games that have already been played still refer to it. Mark it retired instead, and it will never be dealt again:

```json
{ "id": "530mv7pz", "text": "24-hour media coverage.", "retired": true }
```

The checks compare your pull request with the decks on `main`. If any deck or card on `main` is missing from your version, or a card has changed colour, they fail.

## Adding cards

1. Add the card without an id:

   ```json
   { "text": "The card's text, as printed." }
   ```

2. Open your pull request. The checks fail and suggest a new id for each card that hasn't got one.
3. Copy each id into its card:

   ```json
   { "id": "q7k2mx4p", "text": "The card's text, as printed." }
   ```

A new black card also needs its `pick` and `draw`.

If you have Node.js, `npm run ids -- 5` prints five new ids, so you can add them before opening the pull request.

## Picture cards

1. Put the picture in the folder named after the deck, next to the deck file: `decks/<deck id>/`.
2. Name the file in lowercase, ending `.jpg`, `.png` or `.webp`.
3. Add it to the card, with `alt` text describing the picture for players who can't see it:

   ```json
   { "id": "z35jdycw", "text": "This cowboy.", "image": { "file": "z35jdycw.jpg", "alt": "A shirtless, muscular man in a cowboy hat and jeans." } }
   ```

A card can have text, a picture, or both. Every picture in a deck's folder must belong to one of its cards.

## Adding a deck

1. Create `decks/<deck id>.json`. Use lowercase words joined by hyphens for the id, like `red-box`.
2. Set `type` to `base` if the deck can be played on its own, or `expansion` if it's added to a base deck.

Like card ids, a deck's id never changes. To rename a deck, change its `name`.

## What the checks look for

- Every deck file follows the deck format in `schema/deck.schema.json`.
- Every deck file is named after its deck's id.
- No two cards share an id.
- Every deck and card on `main` is still there, and no card has changed colour.
- Every picture a card uses exists, and every other file in `decks/` is a picture a card uses.

## Running the checks yourself

You need Node.js 22.18 or later. From the repository folder:

```sh
npm ci
npm test
```

To compare with the latest `main`, run `git fetch` first. Without a copy of `main`, for example in a downloaded zip, that comparison is skipped.
