// Default seed data for Aranya's Portfolio.
// Site content lives in seedContent.json; the frontend's built-in copy is generated from the
// same file (npm run sync-defaults in the repo root), so the two never drift apart.

const content = require("./seedContent.json");

const seedData = {
  admin: {
    username: "AKD",
    email: "aranya.akd@gmail.com",
  },
  ...content,
};

module.exports = seedData;
