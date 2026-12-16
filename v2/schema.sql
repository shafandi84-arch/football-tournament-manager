PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS tournaments(id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, format TEXT NOT NULL DEFAULT 'group_knockout', win_points INTEGER NOT NULL DEFAULT 3, draw_points INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS teams(id TEXT PRIMARY KEY, tournament_id TEXT NOT NULL REFERENCES tournaments(id), name TEXT NOT NULL, group_name TEXT, manager TEXT, status TEXT NOT NULL DEFAULT 'pending', UNIQUE(tournament_id,name));
CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, team_id TEXT NOT NULL REFERENCES teams(id), name TEXT NOT NULL, jersey INTEGER NOT NULL CHECK(jersey BETWEEN 0 AND 999), position TEXT, UNIQUE(team_id,jersey));
CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY, tournament_id TEXT NOT NULL REFERENCES tournaments(id), home_id TEXT REFERENCES teams(id), away_id TEXT REFERENCES teams(id), stage TEXT NOT NULL, pitch TEXT, kickoff TEXT, home_score INTEGER CHECK(home_score>=0), away_score INTEGER CHECK(away_score>=0), status TEXT NOT NULL DEFAULT 'scheduled', CHECK(home_id<>away_id));
CREATE TABLE IF NOT EXISTS audit_log(id INTEGER PRIMARY KEY AUTOINCREMENT, tournament_id TEXT REFERENCES tournaments(id), actor TEXT NOT NULL, action TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS matches_tournament ON matches(tournament_id);
CREATE INDEX IF NOT EXISTS teams_tournament ON teams(tournament_id);
