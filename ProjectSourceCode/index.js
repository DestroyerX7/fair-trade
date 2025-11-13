const axios = require("axios");
const express = require("express");
const pgp = require("pg-promise")();
const app = express();
const port = 3000;
const path = require("path");

app.use(express.static(__dirname));

app.use(express.json());
// database configuration
const dbConfig = {
  host: "db", // the database server
  port: 5432, // the database port
  database: process.env.POSTGRES_DB, // the database name
  user: process.env.POSTGRES_USER, // the user account to connect with
  password: process.env.POSTGRES_PASSWORD, // the password of the user account
};

const db = pgp(dbConfig);

// test your database
db.connect()
  .then((obj) => {
    console.log("Database connection successful"); // you can view this message in the docker compose logs
    obj.done(); // success, release the connection;
  })
  .catch((error) => {
    console.log("ERROR:", error.message || error);
  });

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.post("/sign-up", async (req, res) => {
  const { username, password } = req.body;

  const query = `INSERT INTO users (username, password) VALUES ('${username}', '${password}') RETURNING *;`;
  const user = await db.one(query);
  res.send(user);
});

app.get("/get-players", async (req, res) => {
  const response = await axios.get("https://api.sleeper.app/v1/players/nfl");
  res.send(response.data);
});

app.get("/get-player-stats-by-week", async (req, res) => {
  const { playerId } = req.query;

  const response = await axios.get(
    `https://api.sleeper.app/stats/nfl/player/${playerId}?season=2025&season_type=regular&grouping=week`
  );
  res.send(response.data);
});

app.get("/home.html", (req, res) => {
  res.sendFile(path.join(__dirname, "home.html"));
});

// Save a trade
app.post('/save-trade', async (req, res) => {
  const query = `
    INSERT INTO trades (player_received, player_traded, fairness, date)
    VALUES ($1, $2, $3, $4)
    RETURNING *;
  `;
  
  try {
    const result = await db.one(query, [
      req.body.playerReceived,
      req.body.playerTraded,
      req.body.fairness,
      req.body.date
    ]);
    res.json({ success: true, trade: result });
  } catch (error) {
    console.error('Error saving trade:', error);
    res.status(500).json({ error: 'Failed to save trade' });
  }
});

// Get all trades
app.get('/get-trades', async (req, res) => {
  const query = 'SELECT * FROM trades ORDER BY id DESC';
  
  try {
    const result = await db.any(query);
    res.json(result);
  } catch (error) {
    console.error('Error getting trades:', error);
    res.status(500).json({ error: 'Failed to get trades' });
  }
});

// Delete a trade
app.delete('/delete-trade/:id', async (req, res) => {
  const tradeId = req.params.id;
  const query = 'DELETE FROM trades WHERE id = $1';
  
  try {
    await db.none(query, [tradeId]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting trade:', error);
    res.status(500).json({ error: 'Failed to delete trade' });
  }
});

app.listen(port, () => {
  console.log(`Listening on port ${port}...`);
});
