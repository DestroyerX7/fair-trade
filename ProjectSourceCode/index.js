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

const createPlayersTable = `
CREATE TABLE IF NOT EXISTS sleeper_players (
  player_id        VARCHAR(32) PRIMARY KEY,
  first_name       VARCHAR(64),
  last_name        VARCHAR(64),
  position         VARCHAR(8),
  team             VARCHAR(8),
  search_full_name VARCHAR(128),
  search_last_name VARCHAR(64)
);
`;

async function populatePlayersTable() {
  try {
    console.log("Fetching Sleeper players");
    const response = await axios.get("https://api.sleeper.app/v1/players/nfl");
    const data = response.data;

    const insertQuery = `
      INSERT INTO sleeper_players (
        player_id, first_name, last_name, position, team, search_full_name, search_last_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (player_id) DO UPDATE
      SET first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name,
          position = EXCLUDED.position,
          team = EXCLUDED.team,
          search_full_name = EXCLUDED.search_full_name,
          search_last_name = EXCLUDED.search_last_name;
    `;

    let count = 0;
    for (const playerId in data) {
      const p = data[playerId];
      const values = [
        playerId,
        p.first_name || "",
        p.last_name || "",
        p.position || null,
        p.team || null,
        p.search_full_name || null,
        p.search_last_name || null,
      ];
      await db.none(insertQuery, values);
      count++;
    }

    console.log(`Sleeper players table populated with ${count} players.`);
  } catch (error) {
    console.error("Error populating players table:", error.message);
  }
}


// test your database
db.connect()
  .then(async (obj) => {
    console.log("Database connection successful"); // you can view this message in the docker compose logs
    obj.done(); // success, release the connection;

    //Ensure player table exists
    await db.none(createPlayersTable)

    await populatePlayersTable();

    console.log("Player table ready to use");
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
