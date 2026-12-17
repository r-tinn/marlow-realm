CREATE TABLE realm (
  id INTEGER PRIMARY KEY,
  revision INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  writer TEXT NOT NULL,
  world TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE heroes (
  owner TEXT PRIMARY KEY NOT NULL,
  profile TEXT NOT NULL
);
