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

CREATE TABLE IF NOT EXISTS user_trades (
    id SERIAL PRIMARY KEY,

    user_id INTEGER NOT NULL,
    player_id VARCHAR(32) NOT NULL,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE
);