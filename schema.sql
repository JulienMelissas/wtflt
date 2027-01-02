-- One row per search on /recommend
CREATE TABLE searches (
  artist TEXT NOT NULL,
  -- How many artists we found, or NULL if Last.fm doesn't know this one
  results INTEGER,
  searched_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
