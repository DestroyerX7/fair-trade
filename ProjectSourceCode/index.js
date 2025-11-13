const axios = require("axios");
const express = require("express");
const pgp = require("pg-promise")();
const app = express();
const port = 3000;
const path = require("path");

app.use(express.static(__dirname));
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

app.get("/get-user-trades", async (req, res) => {
  const { userId } = req.query;

  const tempData = [
    {
      playerRecieved: "Josh Allen",
      playerTraded: "Sauce Garner",
      fairness: "1",
      date: "11/09/2025",
    },
  ];

  res.send(tempData);
});

app.listen(port, () => {
  console.log(`Listening on port ${port}...`);
});
