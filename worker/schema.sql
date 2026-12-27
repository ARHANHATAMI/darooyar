CREATE TABLE IF NOT EXISTS users(endpoint TEXT PRIMARY KEY, sub TEXT, meds TEXT, taken TEXT, sent TEXT DEFAULT '{}');
