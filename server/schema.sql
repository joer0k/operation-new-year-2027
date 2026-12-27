CREATE TABLE IF NOT EXISTS lessons(
 id TEXT PRIMARY KEY, title TEXT NOT NULL, task TEXT NOT NULL,
 created INTEGER NOT NULL, expires INTEGER NOT NULL, closed INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS work(
 lesson TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
 student TEXT NOT NULL, name TEXT NOT NULL, draft TEXT NOT NULL, solved TEXT, updated INTEGER NOT NULL,
 PRIMARY KEY(lesson, student)
);
CREATE INDEX IF NOT EXISTS recent ON work(lesson,updated);
-- Full campaign storage
CREATE TABLE IF NOT EXISTS mission_work(
 lesson TEXT NOT NULL, student TEXT NOT NULL, mission INTEGER NOT NULL,
 draft TEXT NOT NULL, solved TEXT, best TEXT, stars INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL,
 PRIMARY KEY(lesson, student, mission),
 FOREIGN KEY(lesson,student) REFERENCES work(lesson,student) ON DELETE CASCADE
);
