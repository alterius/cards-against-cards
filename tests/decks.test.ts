import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { Ajv2020, type ErrorObject, type SchemaObject } from "ajv/dist/2020.js";
import {
  type Card,
  cardIdsIn,
  type Colour,
  colours,
  type Deck,
  decksDir,
  generateId,
  readDeckFiles,
  readJson,
  root,
  schemaPath,
} from "../scripts/catalog.ts";

interface CheckedFile {
  name: string;
  json: unknown;
  problems: string[];
}

const ajv = new Ajv2020({ allErrors: true, verbose: true });
ajv.addKeyword("patternErrorMessage");
const validate = ajv.compile(readJson(schemaPath) as SchemaObject);

const deckFiles = readDeckFiles();
const taken = new Set(deckFiles.flatMap((file) => cardIdsIn(file.json)));

const files: CheckedFile[] = deckFiles.map((file) => ({
  name: file.name,
  json: file.json,
  problems: file.error === undefined ? schemaProblems(file.json) : [`This isn't valid JSON: ${file.error}`],
}));

const decks = files
  .filter((file) => file.problems.length === 0)
  .map((file) => ({ name: file.name, deck: file.json as Deck }));

const skip = decks.length === files.length ? false : "fix the deck format first";

const published = readPublishedDecks();
const publishedSkip = skip || (published === undefined ? "there's no copy of main to compare with" : false);

describe("deck format", () => {
  for (const file of files) {
    test(file.name, () => expectNone(file.problems));
  }
});

test("decks are named after their id", { skip }, () => {
  expectNone(decks
    .filter(({ name, deck }) => name !== `${deck.id}.json`)
    .map(({ name, deck }) => `Rename ${name} to ${deck.id}.json.`));
});

test("card ids are unique", { skip }, () => {
  const usedBy = new Map<string, string[]>();
  for (const { deck } of decks) {
    for (const colour of colours) {
      deck[colour].forEach((card, index) => {
        usedBy.set(card.id, [...usedBy.get(card.id) ?? [], cardLabel(deck, colour, index)]);
      });
    }
  }
  expectNone([...usedBy]
    .filter(([, labels]) => labels.length > 1)
    .map(([id, labels]) => `${id} is used by ${labels.join(" and ")}. Give the newer card a new id.`));
});

describe("everything on main is still here", () => {
  test("no deck has gone", { skip: publishedSkip }, () => {
    const deckIds = new Set(decks.map(({ deck }) => deck.id));
    expectNone((published ?? [])
      .filter((deck) => !deckIds.has(deck.id))
      .map((deck) => `Deck ${deck.id} has gone, with its cards. Decks are never removed, and their ids never change.`));
  });

  test("no card has gone or changed colour", { skip: publishedSkip }, () => {
    const deckIds = new Set(decks.map(({ deck }) => deck.id));
    const colourOf = new Map<string, Colour>();
    for (const { deck } of decks) {
      for (const colour of colours) {
        for (const card of deck[colour]) {
          colourOf.set(card.id, colour);
        }
      }
    }
    const problems: string[] = [];
    for (const deck of (published ?? []).filter((deck) => deckIds.has(deck.id))) {
      for (const colour of colours) {
        deck[colour].forEach((card, index) => {
          const now = colourOf.get(card.id);
          if (now === undefined) {
            problems.push(`${cardLabel(deck, colour, index)}, id ${card.id}, has gone. Cards are never deleted: put it back and add "retired": true.`);
          } else if (now !== colour) {
            problems.push(`${cardLabel(deck, colour, index)}, id ${card.id}, is now a ${now} card. Put it back as it was, retire it, and add a new card instead.`);
          }
        });
      }
    }
    expectNone(problems);
  });
});

describe("images", () => {
  test("every card image exists", { skip }, () => {
    const problems: string[] = [];
    for (const { deck } of decks) {
      for (const colour of colours) {
        deck[colour].forEach((card, index) => {
          if (card.image && !existsSync(join(decksDir, deck.id, card.image.file))) {
            problems.push(`${cardLabel(deck, colour, index)}: decks/${deck.id}/${card.image.file} doesn't exist.`);
          }
        });
      }
    }
    expectNone(problems);
  });

  test("every other file in decks is a picture used by a card", { skip }, () => {
    if (!existsSync(decksDir)) {
      return;
    }
    const filesByDeck = new Map(decks.map(({ deck }) => [
      deck.id,
      new Set(colours.flatMap((colour) => deck[colour].flatMap((card) => card.image ? [card.image.file] : []))),
    ]));
    const problems: string[] = [];
    for (const entry of readdirSync(decksDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".json")) {
        continue;
      }
      const used = filesByDeck.get(entry.name);
      if (!entry.isDirectory() || used === undefined) {
        problems.push(`decks/${entry.name} isn't a deck file or a deck's picture folder. Pictures go in decks/<deck id>/.`);
        continue;
      }
      for (const file of readdirSync(join(decksDir, entry.name))) {
        if (!used.has(file)) {
          problems.push(`decks/${entry.name}/${file} isn't used by any card in ${entry.name}.`);
        }
      }
    }
    expectNone(problems);
  });
});

function expectNone(problems: string[]): void {
  if (problems.length > 0) {
    assert.fail(problems.join("\n"));
  }
}

function cardLabel(deck: Deck, colour: Colour, index: number): string {
  const text = deck[colour][index]?.text;
  return `${deck.id} ${colour} card ${index + 1}${text ? ` (${truncate(text)})` : ""}`;
}

function truncate(text: string): string {
  return text.length > 40 ? `${text.slice(0, 40)}…` : text;
}

function schemaProblems(json: unknown): string[] {
  if (validate(json)) {
    return [];
  }
  return (validate.errors ?? [])
    .filter((error) => error.keyword !== "if" && !error.schemaPath.includes("/anyOf/"))
    .map((error) => `${location(json, error.instancePath)}: ${message(error)}`);
}

function location(json: unknown, instancePath: string): string {
  const [colour, index, ...rest] = instancePath.split("/").slice(1);
  if ((colour === "black" || colour === "white") && index !== undefined) {
    const card = (json as Record<Colour, Partial<Card>[]>)[colour][Number(index)];
    const text = card?.text ? ` (${truncate(card.text)})` : "";
    const field = rest.length > 0 ? ` ${rest.join(".")}` : "";
    return `${colour} card ${Number(index) + 1}${text}${field}`;
  }
  return instancePath === "" ? "deck" : instancePath.slice(1).replaceAll("/", ".");
}

function message(error: ErrorObject): string {
  switch (error.keyword) {
    case "required":
      return error.params.missingProperty === "id"
        ? `has no id. Add "id": "${generateId(taken)}"`
        : `needs "${error.params.missingProperty}"`;
    case "anyOf":
      return "needs text, an image, or both";
    case "additionalProperties":
      return `"${error.params.additionalProperty}" isn't part of the deck format`;
    case "enum":
      return `must be one of ${(error.params.allowedValues as unknown[]).map((value) => JSON.stringify(value)).join(", ")}`;
    case "const":
      return `must be ${JSON.stringify(error.params.allowedValue)}`;
    case "pattern":
      return error.parentSchema?.patternErrorMessage ?? error.message ?? "doesn't match the format";
    default:
      return error.message ?? error.keyword;
  }
}

function readPublishedDecks(): Deck[] | undefined {
  let base: string;
  try {
    base = git("merge-base", "HEAD", "origin/main").trim();
  } catch {
    return undefined;
  }
  return git("ls-tree", "--name-only", base, "decks/")
    .split("\n")
    .filter((path) => path.endsWith(".json"))
    .map((path) => JSON.parse(git("show", `${base}:${path}`)) as Deck);
}

function git(...args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}
