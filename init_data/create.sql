CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(20) NOT NULL,
    password VARCHAR(128) NOT NULL
);

--Static player key to perform stat API calls
CREATE TABLE IF NOT EXISTS players (

    player_id VARCHAR(32) PRIMARY KEY,

    first_name       VARCHAR(64) NOT NULL,
    last_name        VARCHAR(64) NOT NULL,
    position         VARCHAR(8),
    team             VARCHAR(8)
);

CREATE TABLE IF NOT EXISTS trades (
    id SERIAL PRIMARY KEY,

    playerReceived VARCHAR(64) NOT NULL,
    playerTraded VARCHAR(64) NOT NULL,
    fairness VARCHAR(64) NOT NULL,
    date VARCHAR(64) NOT NULL,

    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_team_players (
    id SERIAL PRIMARY KEY,

    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    player_id VARCHAR(32) NOT NULL REFERENCES players(player_id) ON DELETE CASCADE
);