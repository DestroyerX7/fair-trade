CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(20) NOT NULL,
    password VARCHAR(128) NOT NULL
);

--Static player key to perform stat API calls
CREATE TABLE IF NOT EXISTS players (
    player_id INT NOT NULL,
    team_id INT NOT NULL,
    position VARCHAR(50),
    PRIMARY KEY (player_id, team_id)
);