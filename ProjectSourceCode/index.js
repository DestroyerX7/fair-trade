const axios = require("axios");
const express = require("express");
const app = express();
const port = 3000;

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.get("/get-players", async (req, res) => {
  const response = await axios.get("https://api.sleeper.app/v1/players/nfl");
  res.send(response.data);
});

app.get("/get-player-stats-by-week", async (req, res) => {
  const { playerId } = req.query;

  const response = await axios.get(
    `https://api.sleeper.com/stats/nfl/player/${playerId}?season=2025&season_type=regular&grouping=week`
  );
  res.send(response.data);
});

app.listen(port, () => {
  console.log(`Listening on port ${port}...`);
});
