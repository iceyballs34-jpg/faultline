CREATE TABLE IF NOT EXISTS invites (
  sender TEXT NOT NULL,
  recipient TEXT NOT NULL,
  code TEXT NOT NULL,
  stamp INTEGER NOT NULL,
  PRIMARY KEY(recipient,sender)
);
