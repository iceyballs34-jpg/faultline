CREATE TABLE IF NOT EXISTS friends (
  sender TEXT NOT NULL,
  recipient TEXT NOT NULL,
  accepted INTEGER NOT NULL DEFAULT 0,
  stamp INTEGER NOT NULL,
  PRIMARY KEY(sender, recipient)
);
