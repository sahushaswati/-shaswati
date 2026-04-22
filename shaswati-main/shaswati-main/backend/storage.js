import fs from "fs/promises";
import path from "path";
import { Pool } from "pg";

const DATA_DIR = path.resolve("backend/data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const DEFAULT_DB = {
  users: [],
  userData: {},
};

const createDefaultUserData = () => ({
  tasks: [],
  stats: null,
  profileImage: null,
  reminderEnabled: false,
  reminderTone: null,
});

const normalizeUserData = (value = {}) => ({
  tasks: Array.isArray(value.tasks) ? value.tasks : [],
  stats: value.stats || null,
  profileImage: value.profileImage || null,
  reminderEnabled: Boolean(value.reminderEnabled),
  reminderTone: value.reminderTone || null,
});

const getStorageDriver = () =>
  (process.env.STORAGE_DRIVER || (process.env.DATABASE_URL ? "postgres" : "json")).toLowerCase();

const isUsingPostgres = () => getStorageDriver() === "postgres";
const getDatabaseUrl = () => process.env.DATABASE_URL || "";
const isDatabaseConfigured = () => Boolean(getDatabaseUrl());
const shouldUseSsl = () => (process.env.DATABASE_SSL || "true").toLowerCase() !== "false";

let pool = null;
let poolCacheKey = "";
let postgresReadyPromise = null;

const getPool = () => {
  const databaseUrl = getDatabaseUrl();
  const sslEnabled = shouldUseSsl();
  const nextKey = `${databaseUrl}|${sslEnabled}`;

  if (!pool || poolCacheKey !== nextKey) {
    pool = new Pool({
      connectionString: databaseUrl,
      ssl: sslEnabled ? { rejectUnauthorized: false } : false,
    });
    poolCacheKey = nextKey;
    postgresReadyPromise = null;
  }

  return pool;
};

const ensureDb = async () => {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
  }
};

const loadDb = async () => {
  await ensureDb();
  const raw = await fs.readFile(DB_PATH, "utf8");
  try {
    return JSON.parse(raw);
  } catch {
    return { ...DEFAULT_DB };
  }
};

const saveDb = async (db) => {
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
};

const ensurePostgresReady = async () => {
  if (!isUsingPostgres()) return;
  if (!isDatabaseConfigured()) {
    throw new Error("STORAGE_DRIVER is set to postgres but DATABASE_URL is missing.");
  }

  if (!postgresReadyPromise) {
    const activePool = getPool();
    postgresReadyPromise = (async () => {
      await activePool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      await activePool.query(`
        CREATE TABLE IF NOT EXISTS user_data (
          user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
          stats JSONB,
          profile_image TEXT,
          reminder_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          reminder_tone TEXT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
    })();
  }

  return postgresReadyPromise;
};

const getPgUserByQuery = async (column, value) => {
  await ensurePostgresReady();
  const activePool = getPool();
  const { rows } = await activePool.query(
    `
      SELECT
        id,
        name,
        email,
        password_hash AS "passwordHash",
        created_at AS "createdAt"
      FROM users
      WHERE ${column} = $1
      LIMIT 1
    `,
    [value]
  );
  return rows[0] || null;
};

const getPgUserData = async (userId) => {
  await ensurePostgresReady();
  const activePool = getPool();
  const { rows } = await activePool.query(
    `
      SELECT
        tasks,
        stats,
        profile_image AS "profileImage",
        reminder_enabled AS "reminderEnabled",
        reminder_tone AS "reminderTone"
      FROM user_data
      WHERE user_id = $1
      LIMIT 1
    `,
    [userId]
  );

  if (!rows[0]) {
    return createDefaultUserData();
  }

  return normalizeUserData(rows[0]);
};

export const ensureStorageReady = async () => {
  if (isUsingPostgres()) {
    await ensurePostgresReady();
    return;
  }
  await ensureDb();
};

export { getStorageDriver, isDatabaseConfigured };

export const getUserByEmail = async (email) => {
  if (isUsingPostgres()) {
    return getPgUserByQuery("LOWER(email)", email.toLowerCase());
  }

  const db = await loadDb();
  return db.users.find((user) => user.email.toLowerCase() === email.toLowerCase()) || null;
};

export const getUserById = async (id) => {
  if (isUsingPostgres()) {
    return getPgUserByQuery("id", id);
  }

  const db = await loadDb();
  return db.users.find((user) => user.id === id) || null;
};

export const createUser = async ({ id, name, email, passwordHash }) => {
  if (isUsingPostgres()) {
    await ensurePostgresReady();
    const activePool = getPool();
    const client = await activePool.connect();

    try {
      await client.query("BEGIN");
      await client.query(
        `
          INSERT INTO users (id, name, email, password_hash)
          VALUES ($1, $2, $3, $4)
        `,
        [id, name, email, passwordHash]
      );

      const defaults = createDefaultUserData();
      await client.query(
        `
          INSERT INTO user_data (
            user_id,
            tasks,
            stats,
            profile_image,
            reminder_enabled,
            reminder_tone
          )
          VALUES ($1, $2::jsonb, $3::jsonb, $4, $5, $6)
          ON CONFLICT (user_id) DO NOTHING
        `,
        [
          id,
          JSON.stringify(defaults.tasks),
          defaults.stats ? JSON.stringify(defaults.stats) : null,
          defaults.profileImage,
          defaults.reminderEnabled,
          defaults.reminderTone,
        ]
      );

      await client.query("COMMIT");
      return;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  const db = await loadDb();
  db.users.push({
    id,
    name,
    email,
    passwordHash,
    createdAt: new Date().toISOString(),
  });
  db.userData[id] = db.userData[id] || createDefaultUserData();
  await saveDb(db);
};

export const getStoredUserData = async (userId) => {
  if (isUsingPostgres()) {
    return getPgUserData(userId);
  }

  const db = await loadDb();
  const existing = db.userData[userId];
  if (!existing) {
    return createDefaultUserData();
  }
  return normalizeUserData(existing);
};

export const setStoredUserData = async (
  userId,
  { tasks, stats, profileImage, reminderEnabled, reminderTone }
) => {
  if (isUsingPostgres()) {
    const previous = await getPgUserData(userId);
    const next = {
      tasks: Array.isArray(tasks) ? tasks : previous.tasks,
      stats: stats || previous.stats || null,
      profileImage: profileImage ?? previous.profileImage ?? null,
      reminderEnabled:
        typeof reminderEnabled === "boolean"
          ? reminderEnabled
          : Boolean(previous.reminderEnabled),
      reminderTone: reminderTone ?? previous.reminderTone ?? null,
    };

    await ensurePostgresReady();
    const activePool = getPool();
    await activePool.query(
      `
        INSERT INTO user_data (
          user_id,
          tasks,
          stats,
          profile_image,
          reminder_enabled,
          reminder_tone,
          updated_at
        )
        VALUES ($1, $2::jsonb, $3::jsonb, $4, $5, $6, NOW())
        ON CONFLICT (user_id) DO UPDATE SET
          tasks = EXCLUDED.tasks,
          stats = EXCLUDED.stats,
          profile_image = EXCLUDED.profile_image,
          reminder_enabled = EXCLUDED.reminder_enabled,
          reminder_tone = EXCLUDED.reminder_tone,
          updated_at = NOW()
      `,
      [
        userId,
        JSON.stringify(next.tasks),
        next.stats ? JSON.stringify(next.stats) : null,
        next.profileImage,
        next.reminderEnabled,
        next.reminderTone,
      ]
    );

    return next;
  }

  const db = await loadDb();
  const previous = db.userData[userId] || createDefaultUserData();
  db.userData[userId] = {
    tasks: Array.isArray(tasks) ? tasks : previous.tasks,
    stats: stats || previous.stats || null,
    profileImage: profileImage ?? previous.profileImage ?? null,
    reminderEnabled:
      typeof reminderEnabled === "boolean" ? reminderEnabled : Boolean(previous.reminderEnabled),
    reminderTone: reminderTone ?? previous.reminderTone ?? null,
    updatedAt: new Date().toISOString(),
  };
  await saveDb(db);
  return db.userData[userId];
};
