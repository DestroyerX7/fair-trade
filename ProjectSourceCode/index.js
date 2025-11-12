//  Imported Dependencies
const express = require('express'); 
const app = express();
const handlebars = require('express-handlebars');
const Handlebars = require('handlebars');
const path = require('path');
const pgp = require('pg-promise')(); 
const bodyParser = require('body-parser');
const session = require('express-session'); 
const bcrypt = require('bcryptjs'); 
const axios = require('axios'); 
const port = 3000;

 // Connect to DB
const hbs = handlebars.create({
  extname: 'hbs',
  layoutsDir: path.join(__dirname, 'login/views/layouts'),
  partialsDir: path.join(__dirname, 'login/views/partials'),
});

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

 // App Settings

app.engine('hbs', hbs.engine);
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'login/views'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-secret',
    saveUninitialized: false,
    resave: false,
  })
);

 // API Routes

// Root -> login
app.get("/", (req, res) => {
  res.redirect('/login');
});

/* --------------------- Register ---------------------- */

app.get('/register', (req, res) => {
  const message = req.session.message;
  const error = req.session.error;
  delete req.session.message;
  delete req.session.error;
  res.render('pages/register', { message, error });
});

app.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      req.session.message = 'Username and password are required.';
      req.session.error = true;
      return res.redirect('/register');
    }

    const existing = await db.oneOrNone(
      'SELECT 1 FROM users WHERE username = $1',
      [username]
    );
    if (existing) {
      req.session.message = 'Username already exists.';
      req.session.error = true;
      return res.redirect('/register');
    }

    const hash = await bcrypt.hash(password, 10);
    await db.none(
      'INSERT INTO users(username, password) VALUES($1, $2)',
      [username, hash]
    );

    req.session.message = 'Registration successful. Please log in.';
    req.session.error = false;
    res.redirect('/login');
  } catch (err) {
    console.error('Error registering user:', err.message || err);
    req.session.message = 'Registration failed. Try again.';
    req.session.error = true;
    res.redirect('/register');
  }
});

/* ---------------------- Login ----------------------- */

app.get('/login', (req, res) => {
  const message = req.session.message;
  const error = req.session.error;
  delete req.session.message;
  delete req.session.error;
  res.render('pages/login', { message, error });
});

app.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    console.log('Login attempt for username:', username);

    if (!username || !password) {
      console.log('Missing username or password');
      return res.render('pages/login', {
        message: 'Username and password are required.',
        error: true,
      });
    }

    const user = await db.oneOrNone('SELECT username, password FROM users WHERE username = $1', [username]);
    console.log('User found:', user ? 'yes' : 'no');

    if (!user) {
      return res.render('pages/login', {
        message: 'No account found. Please check your credentials.',
        error: true,
      });
    }

    console.log('Comparing passwords...');
    const match = await bcrypt.compare(password, user.password);
    console.log('Password match:', match ? 'yes' : 'no');

    if (!match) {
      return res.render('pages/login', {
        message: 'Incorrect username or password.',
        error: true,
      });
    }

    // Save user in session
    req.session.user = { username: user.username };
    console.log('Setting session user:', req.session.user);

    req.session.save((err) => {
      if (err) {
        console.error('Session save error:', err);
        return res.render('pages/login', {
          message: 'Error saving session.',
          error: true,
        });
      }
      console.log('Session saved, redirecting to /home');
      res.redirect('/home');
    });
  } catch (err) {
    console.error('Login error:', err);
    res.render('pages/login', {
      message: 'An error occurred. Please try again.',
      error: true,
    });
  }
});

/* ---------------------- Home ----------------------- */

app.get('/home', (req, res) => {
  // Check if user is logged in
  if (!req.session.user) {
    return res.redirect('/login');
  }
  // Serve the static home.html file
  res.sendFile(path.join(__dirname, 'home.html'));
});

/* --------------------- Logout ---------------------- */

app.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Session destroy error:', err);
    }
    res.redirect('/login');
  });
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
    `https://api.sleeper.com/stats/nfl/player/${playerId}?season=2025&season_type=regular&grouping=week`
  );
  res.send(response.data);
});

app.listen(port, () => {
  console.log(`Listening on port ${port}...`);
});
