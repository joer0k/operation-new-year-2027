CREATE TABLE IF NOT EXISTS mission_work(
 lesson TEXT NOT NULL, student TEXT NOT NULL, mission INTEGER NOT NULL,
 draft TEXT NOT NULL, solved TEXT, best TEXT, stars INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL,
 PRIMARY KEY(lesson, student, mission),
 FOREIGN KEY(lesson,student) REFERENCES work(lesson,student) ON DELETE CASCADE
);
