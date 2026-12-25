# Dead Hungry

A zombie restaurant management game that runs in your browser. Cook questionable food, bite your customers, put them to work and raid the competition.

## Play

Download or clone this project, then open `index.html` in a browser. Or, with Node installed, run `node serve.js` and open http://localhost:4173.

Progress saves automatically in your browser, in three slots, and carries over when the game is updated.

## Adding content

Recipes, furniture, rivals and goals live in `js/data.js`. New dishes and furniture also need a drawing in `js/art-icons.js` or `js/art-furniture.js`.

## Changing the game without breaking saves

Read the save compatibility note in `js/game.js` first. In short: never rename the save key, give new fields a default in `fresh()`, and add a migration if a field changes meaning. When you publish an update, raise the `?v=` number on every file in `index.html` so browsers fetch the new version.

Built with plain HTML, CSS, JavaScript and Canvas. No dependencies.
