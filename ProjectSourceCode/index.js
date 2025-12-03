//  Imported Dependencies
const express = require("express");
const app = express();
const handlebars = require("express-handlebars");
const Handlebars = require("handlebars");
const path = require("path");
const pgp = require("pg-promise")();
const bodyParser = require("body-parser");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const axios = require("axios");
const port = 3000;

// Handlebars configuration for login views
const hbs = handlebars.create({
  extname: "hbs",
  layoutsDir: path.join(__dirname, "login/views/layouts"),
  partialsDir: path.join(__dirname, "login/views/partials"),
});

// Express middleware setup
app.use(express.static(__dirname));
app.use(express.json());
// database configuration
const dbConfig = {
  host: process.env.HOST || "db", // the database server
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
    await db.none(createPlayersTable);

    await populatePlayersTable();

    console.log("Player table ready to use");
  })
  .catch((error) => {
    console.log("ERROR:", error.message || error);
  });

// App Settings

app.engine("hbs", hbs.engine);
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "login/views"));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret",
    saveUninitialized: false,
    resave: false,
  })
);

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
};

// API Routes

// Root -> login
app.get("/", (req, res) => {
  res.redirect("/login");
});

// Handlebars engine setup
app.engine("hbs", hbs.engine);
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "login/views"));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret",
    saveUninitialized: false,
    resave: false,
  })
);

// Root -> login
app.get("/", (req, res) => {
  res.redirect("/login");
});

/* --------------------- Register ---------------------- */

app.get("/register", (req, res) => {
  const message = req.session.message;
  const error = req.session.error;
  delete req.session.message;
  delete req.session.error;
  res.render("pages/register", { message, error });
});

app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      req.session.message = "Username and password are required.";
      req.session.error = true;
      return res.redirect("/register");
    }

    const existing = await db.oneOrNone(
      "SELECT 1 FROM users WHERE username = $1",
      [username]
    );
    if (existing) {
      req.session.message = "Username already exists.";
      req.session.error = true;
      return res.redirect("/register");
    }

    const hash = await bcrypt.hash(password, 10);
    await db.none("INSERT INTO users(username, password) VALUES($1, $2)", [
      username,
      hash,
    ]);

    req.session.message = "Registration successful. Please log in.";
    req.session.error = false;
    res.redirect("/login");
  } catch (err) {
    console.error("Error registering user:", err.message || err);
    req.session.message = "Registration failed. Try again.";
    req.session.error = true;
    res.redirect("/register");
  }
});

/* ---------------------- Login ----------------------- */

app.get("/login", (req, res) => {
  const message = req.session.message;
  const error = req.session.error;
  delete req.session.message;
  delete req.session.error;
  res.render("pages/login", { message, error });
});

app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    console.log("Login attempt for username:", username);

    if (!username || !password) {
      console.log("Missing username or password");
      return res.render("pages/login", {
        message: "Username and password are required.",
        error: true,
      });
    }

    const user = await db.oneOrNone(
      "SELECT id, username, password FROM users WHERE username = $1",
      [username]
    );
    console.log("User found:", user ? "yes" : "no");

    if (!user) {
      return res.render("pages/login", {
        message: "No account found. Please check your credentials.",
        error: true,
      });
    }

    console.log("Comparing passwords...");
    const match = await bcrypt.compare(password, user.password);
    console.log("Password match:", match ? "yes" : "no");

    if (!match) {
      return res.render("pages/login", {
        message: "Incorrect username or password.",
        error: true,
      });
    }

    // Save user in session with ID and username
    req.session.user = {
      id: user.id,
      username: user.username,
    };
    console.log("Setting session user:", req.session.user);

    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);
        return res.render("pages/login", {
          message: "Error saving session.",
          error: true,
        });
      }
      console.log("Session saved, redirecting to /home");
      res.redirect("/home");
    });
  } catch (err) {
    console.error("Login error:", err);
    res.render("pages/login", {
      message: "An error occurred. Please try again.",
      error: true,
    });
  }
});

/* ---------------------- Home ----------------------- */

app.get("/home", (req, res) => {
  // Check if user is logged in
  if (!req.session.user) {
    return res.redirect("/login");
  }
  // Serve the static home.html file
  res.sendFile(path.join(__dirname, "home.html"));
});

/* --------------------- Logout ---------------------- */

app.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Session destroy error:", err);
    }
    res.redirect("/login");
  });
});

/* --------------------- Protected Pages ---------------------- */

app.get("/trade-history", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "trade-history.html"));
});

app.get("/tradecomparison", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "tradecomparison.html"));
});

app.get("/UserProfile", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "UserProfile.html"));
});

app.get("/graph", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "graph.html"));
});

/* --------------------- Original API Routes for Team ---------------------- */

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
app.post("/save-trade", requireAuth, async (req, res) => {
  const query = `
    INSERT INTO trades (playerReceived, playerTraded, fairness, date, user_id)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;

  try {
    // Validate that user session contains ID
    if (!req.session.user || !req.session.user.id) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    const result = await db.one(query, [
      req.body.playerReceived,
      req.body.playerTraded,
      req.body.fairness,
      req.body.date,
      req.session.user.id,
    ]);
    res.json({ success: true, trade: result });
  } catch (error) {
    console.error("Error saving trade:", error);
    res.status(500).json({ error: "Failed to save trade" });
  }
});

// Get all trades
app.get("/get-trades", requireAuth, async (req, res) => {
  const query = "SELECT * FROM trades ORDER BY id DESC";

  try {
    // Validate that user session contains ID
    if (!req.session.user || !req.session.user.id) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    const result = await db.any(query);
    res.json(result);
  } catch (error) {
    console.error("Error getting trades:", error);
    res.status(500).json({ error: "Failed to get trades" });
  }
});

// Delete a trade (only user's own trades)
app.delete("/delete-trade/:id", requireAuth, async (req, res) => {
  const tradeId = req.params.id;
  const query = "DELETE FROM trades WHERE id = $1";

  try {
    // Validate that user session contains ID
    if (!req.session.user || !req.session.user.id) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    const result = await db.result(query, [tradeId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Trade not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting trade:", error);
    res.status(500).json({ error: "Failed to delete trade" });
  }
});

app.get("/get-user-profile", async (req, res) => {
  try {
    if (!req.session.user || !req.session.user.id) {
      res.redirect("/login");
    }

    const playersQuery = `
      SELECT p.player_id, p.first_name, p.last_name, p.position, p.team
      FROM user_team_players utp
      JOIN players p ON utp.player_id = p.player_id
      WHERE utp.user_id = $1;
    `;
    const players = await db.any(playersQuery, [req.session.user.id]);

    const userQuery = `SELECT * from users WHERE id = $1;`;
    const user = await db.one(userQuery, [req.session.user.id]);

    res.json({ user, players });
  } catch (error) {
    res.status(400).json({ error: "Failed to get user team players" });
  }
});

app.post("/add-profile-player", async (req, res) => {
  try {
    if (!req.session.user || !req.session.user.id) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { player_id, first_name, last_name, position, team } = req.body;

    if (!player_id) {
      return res.status(400).json({ error: "Player ID is required" });
    }

    // Check if player exists in players table, if not, insert it
    const playerExistsQuery = `SELECT * FROM players WHERE player_id = $1;`;
    const existingPlayer = await db.oneOrNone(playerExistsQuery, [player_id]);

    if (!existingPlayer) {
      const insertPlayerQuery = `
        INSERT INTO players (player_id, first_name, last_name, position, team)
        VALUES ($1, $2, $3, $4, $5);
      `;
      await db.none(insertPlayerQuery, [
        player_id,
        first_name,
        last_name,
        position,
        team,
      ]);
    }

    // Check if player is already on user's team
    const teamPlayerExistsQuery = `
      SELECT * FROM user_team_players 
      WHERE user_id = $1 AND player_id = $2;
    `;
    const teamPlayer = await db.oneOrNone(teamPlayerExistsQuery, [
      req.session.user.id,
      player_id,
    ]);

    if (teamPlayer) {
      return res.status(400).json({ error: "Player already on your roster" });
    }

    // Add player to user's team
    const addPlayerQuery = `
      INSERT INTO user_team_players (user_id, player_id)
      VALUES ($1, $2);
    `;
    await db.none(addPlayerQuery, [req.session.user.id, player_id]);

    res.json({ success: true, message: "Player added successfully" });
  } catch (error) {
    console.error("Error adding player:", error);
    res.status(500).json({ error: "Failed to add player" });
  }
});

app.post("/delete-profile-player", async (req, res) => {
  try {
    if (!req.session.user || !req.session.user.id) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { player_id } = req.body;

    if (!player_id) {
      return res.status(400).json({ error: "Player ID is required" });
    }

    // Delete player from user's team
    const deleteQuery = `
      DELETE FROM user_team_players 
      WHERE user_id = $1 AND player_id = $2;
    `;
    const result = await db.result(deleteQuery, [
      req.session.user.id,
      player_id,
    ]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Player not found on your roster" });
    }

    res.json({ success: true, message: "Player removed successfully" });
  } catch (error) {
    console.error("Error deleting player:", error);
    res.status(500).json({ error: "Failed to delete player" });
  }
});

app.listen(port, () => {
  console.log(`Listening on port ${port}...`);
});
