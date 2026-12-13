import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DataSource, isSyntheticTicker, PortfolioHolding, PortfolioState, RiskWindow } from "@/lib/portfolio";
import { computeHoldingRisk, type HoldingRisk } from "@/lib/holding-risk";
import { previousCloseFromCloses } from "@/lib/yahoo-quote";

const DEFAULT_DB_FILE = path.join(process.cwd(), "data", "aladdin.sqlite");
const RENDER_DISK_DIR = "/var/data";

function resolveDatabaseFilePath(): string {
  const configured = (process.env.SQLITE_DB_PATH || "").trim();

  if (configured.length === 0) {
    if (fs.existsSync(RENDER_DISK_DIR)) {
      return path.join(RENDER_DISK_DIR, "aladdin.sqlite");
    }

    return DEFAULT_DB_FILE;
  }

  if (path.isAbsolute(configured)) {
    return configured;
  }

  if (fs.existsSync(RENDER_DISK_DIR)) {
    return path.join(RENDER_DISK_DIR, configured);
  }

  return path.join(process.cwd(), configured);
}

const DB_FILE = resolveDatabaseFilePath();
const DATA_DIR = path.dirname(DB_FILE);

const UPDATED_AT_KEY = "updated_at";
const LAST_PRICE_REFRESH_KEY = "last_price_refresh_at";
const DEFAULT_SNAPSHOT_RETENTION_DAYS = 730;
const MAX_SNAPSHOT_RETENTION_DAYS = 3650;

const LOCAL_USER_ID = "local-user";
const SNAPSHOT_RETENTION_DAYS = readSnapshotRetentionDays();

let dbInstance: DatabaseSync | null = null;

interface MetaRow {
  value: string;
}

interface HoldingRow {
  id: string;
  source: string;
  account: string;
  ticker: string;
  name: string;
  units: number;
  price: number;
  prev_close: number;
  session_open: number;
  session_date: string;
  value: number;
  cost_base: number;
  cost_base_known: number;
  sector: string;
  report_date: string;
  imported_at: string;
}

interface SnapshotRow {
  date: string;
  value: number;
  composition: string | null;
}

interface HoldingTickerRow {
  ticker: string;
  units: number;
}

interface BullionHoldingRow {
  id: string;
  ticker: string;
  name: string;
  sector: string;
  units: number;
}

interface HoldingRiskRow {
  source: string;
  ticker: string;
  value: number;
}

interface YahooChartMeta {
  regularMarketPrice?: number;
  regularMarketOpen?: number;
  previousClose?: number;
  chartPreviousClose?: number;
}

interface YahooChartIndicator {
  close?: Array<number | null>;
}

interface YahooAdjCloseIndicator {
  adjclose?: Array<number | null>;
}

interface YahooChartResult {
  meta?: YahooChartMeta;
  timestamp?: Array<number | null>;
  indicators?: {
    quote?: YahooChartIndicator[];
    adjclose?: YahooAdjCloseIndicator[];
  };
}

interface YahooChartResponse {
  chart?: {
    result?: YahooChartResult[];
  };
}

interface AsxQuoteData {
  price: number | null;
  prevClose: number | null;
  openPrice: number | null;
}

interface DatedPricePoint {
  date: string;
  close: number;
}

interface DatedReturnPoint {
  date: string;
  value: number;
}

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  created_at: string;
  terms_accepted_at?: string;
  email_verified_at?: string | null;
}

interface SessionUserRow {
  user_id: string;
  email: string;
  display_name: string;
  created_at: string;
  expires_at: string;
}

interface BillingSubscriptionRow {
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_price_id: string | null;
  stripe_status: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

interface PriceDipAlertRow {
  id: string;
  user_id: string;
  ticker: string;
  drop_pct_threshold: number;
  enabled: number;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
}

interface PreSignupBillingRow {
  email: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_price_id: string | null;
  stripe_status: string | null;
  current_period_end: string | null;
  checkout_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthPublicUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface AuthUserWithPassword extends AuthPublicUser {
  passwordHash: string;
  emailVerifiedAt: string | null;
}

export interface AuthSessionUser extends AuthPublicUser {
  sessionExpiresAt: string;
  emailVerifiedAt: string | null;
}

export interface BillingSubscription {
  userId: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  stripePriceId: string | null;
  status: string | null;
  currentPeriodEnd: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PreSignupBillingEligibility {
  email: string;
  status: string | null;
  currentPeriodEnd: string | null;
  checkoutCompletedAt: string | null;
  updatedAt: string;
}

export interface PriceRefreshResult {
  state: PortfolioState;
  updatedTickers: string[];
  failedTickers: string[];
  fetchedAt: string;
}

export interface HistoricalRiskEstimateResult {
  source: "yahoo_estimate";
  lessAccurateThanSnapshots: true;
  /*
   * Which book every figure here describes.
   *
   * "holdings" counts an ETF as one position. "lookthrough" counts the
   * companies inside it, so the correlation matrix and the risk contributions
   * name securities. Stated rather than implied, because the two can disagree
   * and a reader needs to know which they are looking at.
   */
  basis: "holdings" | "lookthrough";
  note: string;
  benchmarkSymbol: string;
  benchmarkName: string;
  riskWindow: RiskWindow;
  pointsTarget: number;
  pointsUsed: number;
  returnsCount: number;
  benchmarkPointsUsed: number;
  usedTickers: string[];
  /** Queried against market data and genuinely failed — worth reporting. */
  failedTickers: string[];
  /**
   * Holdings with no live quote by design (super, unlisted funds, gold).
   * Excluding them is expected, not a failure, and calling them "failed" led an
   * AI to tell the user their own fund's ticker did not exist.
   */
  notPriced: string[];
  volatilityAnnualPct: number | null;
  maxDrawdownPct: number | null;
  var95Pct: number | null;
  var95Amount: number | null;
  cvar95Pct: number | null;
  cvar95Amount: number | null;
  betaToBenchmark: number | null;
  trackingErrorAnnualPct: number | null;
  correlationToBenchmark: number | null;
  outlierReturnsRemoved: number;
  cornishFisherVar95Pct: number | null;
  cornishFisherVar95Amount: number | null;
  rsi14: number | null;
  stochastic14: number | null;
  obvValue: number | null;
  obvTrend: string | null;
  correlationMatrix: { tickers: string[]; matrix: number[][] } | null;
  regime: { vix: number | null; label: string; cssClass: string } | null;
  factorExposure: { marketBeta: number | null; sizeBeta: number | null } | null;
  sharpeRatioAnnual: number | null;
  sortinoRatioAnnual: number | null;
  returnSkewness: number | null;
  /**
   * The same measures, per holding, plus each one's share of portfolio risk.
   *
   * Every scalar above describes the book as a whole, which cannot answer
   * "which holding is carrying this?" — and that is usually the question. The
   * per-ticker return series needed for it were already being built here for
   * the correlation matrix and then discarded.
   */
  holdingRisk: HoldingRisk[];
}

export interface PriceDipAlertSetting {
  id: string;
  ticker: string;
  dropPctThreshold: number;
  enabled: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PriceDipAlertUpsertInput {
  ticker: string;
  dropPctThreshold: number;
  enabled: boolean;
}

const RISK_WINDOW_SETTINGS: Record<RiskWindow, { label: string; yahooRange: string; maxPoints: number }> = {
  "1M": { label: "1M", yahooRange: "3mo", maxPoints: 21 },
  "3M": { label: "3M", yahooRange: "6mo", maxPoints: 63 },
  "1Y": { label: "1Y", yahooRange: "2y", maxPoints: 252 },
};

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    dbInstance = new DatabaseSync(DB_FILE);
    dbInstance.exec("PRAGMA journal_mode = WAL;");
    initSchema(dbInstance);
  }

  return dbInstance;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS holdings (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      account TEXT NOT NULL,
      ticker TEXT NOT NULL,
      name TEXT NOT NULL,
      units REAL NOT NULL,
      price REAL NOT NULL,
      prev_close REAL NOT NULL DEFAULT 0,
      session_open REAL NOT NULL DEFAULT 0,
      session_date TEXT NOT NULL DEFAULT '',
      value REAL NOT NULL,
      cost_base REAL NOT NULL,
      cost_base_known INTEGER NOT NULL DEFAULT 0,
      sector TEXT NOT NULL,
      report_date TEXT NOT NULL,
      imported_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_holdings_source ON holdings (source);
    CREATE INDEX IF NOT EXISTS idx_holdings_report_date ON holdings (report_date);

    CREATE TABLE IF NOT EXISTS snapshots (
      date TEXT PRIMARY KEY,
      value REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    /*
     * Resolved fund constituents.
     *
     * An N-PORT filing can run to thirteen thousand lines, and the underlying
     * data changes at most quarterly, so re-fetching and re-parsing it per page
     * view would be slow for no benefit — and would hammer EDGAR, which rate
     * limits by user agent.
     *
     * Keyed by ticker alone, not by user: a fund's holdings are a public fact
     * about the fund, identical for everyone who owns it. Rows uploaded by a
     * user are the exception and carry their user id, since those are that
     * person's own file.
     */
    CREATE TABLE IF NOT EXISTS fund_compositions (
      ticker TEXT NOT NULL,
      user_id TEXT NOT NULL DEFAULT '',
      fund_name TEXT NOT NULL DEFAULT '',
      route TEXT NOT NULL,
      source TEXT NOT NULL,
      as_of TEXT NOT NULL,
      constituents TEXT NOT NULL,
      constituent_count INTEGER NOT NULL DEFAULT 0,
      coverage_pct REAL,
      coverage_note TEXT NOT NULL DEFAULT '',
      fetched_at TEXT NOT NULL,
      PRIMARY KEY (ticker, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_fund_compositions_fetched ON fund_compositions (fetched_at);

    /*
     * Tickers that could not be resolved, so a miss is not retried on every
     * page load. Most tickers in a portfolio are ordinary shares and will never
     * resolve; without this, each one costs two EDGAR requests every time.
     */
    CREATE TABLE IF NOT EXISTS fund_resolution_misses (
      ticker TEXT PRIMARY KEY,
      reason TEXT NOT NULL,
      resolver_version INTEGER NOT NULL DEFAULT 0,
      checked_at TEXT NOT NULL
    );

    /*
     * Whether a ticker is a fund or a company. A public fact about the
     * instrument, so keyed by ticker alone like fund_compositions, and cached
     * for a long time: an instrument does not change kind. Without this the
     * look-through panel would ask the exchange about every holding on every
     * load, and it exists at all because the panel used to assume everything
     * was a fund and offer to read BHP's portfolio.
     */
    /*
     * ISIN and CUSIP to a Yahoo symbol.
     *
     * A fact about the security, not about any portfolio, so keyed by the
     * identifier and shared. A blank symbol is a remembered miss: a security
     * with no US or ASX composite listing, which stays inside its fund's own
     * price series rather than being priced wrongly.
     */
    /*
     * OAuth 2.1, so an AI client can reach the account without a terminal.
     *
     * The MCP connector used to be a zip you downloaded, unzipped and ran a
     * setup command for. A remote MCP server is a URL pasted into a settings
     * box — but only if something can issue it tokens, and the client registers
     * itself rather than being configured by hand (RFC 7591), because Claude
     * has no way to know about SPECTRE in advance and a human should not have
     * to broker that.
     *
     * Three tables: who registered, codes in flight, and tokens issued. All of
     * it sits on top of the accounts that already exist — authorising is a
     * signed-in user pressing a button, not a second identity system.
     */
    CREATE TABLE IF NOT EXISTS oauth_clients (
      client_id TEXT PRIMARY KEY,
      client_secret_hash TEXT NOT NULL DEFAULT '',
      client_name TEXT NOT NULL DEFAULT '',
      redirect_uris TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    /*
     * Authorization codes. Single use and short lived, holding the PKCE
     * challenge the client must prove it knows, and the resource the resulting
     * token is for — a token minted for one resource must not work at another.
     */
    CREATE TABLE IF NOT EXISTS oauth_codes (
      code_hash TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      redirect_uri TEXT NOT NULL,
      code_challenge TEXT NOT NULL,
      scope TEXT NOT NULL DEFAULT '',
      resource TEXT NOT NULL DEFAULT '',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    /*
     * Access and refresh tokens, stored as hashes: a leaked database should not
     * hand over working credentials. The audience is checked on every MCP request
     * — a token issued for something else must be refused, which is the whole
     * point of the resource parameter.
     */
    CREATE TABLE IF NOT EXISTS oauth_tokens (
      token_hash TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      client_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      scope TEXT NOT NULL DEFAULT '',
      audience TEXT NOT NULL DEFAULT '',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_oauth_tokens_user ON oauth_tokens (user_id);
    CREATE INDEX IF NOT EXISTS idx_oauth_tokens_expiry ON oauth_tokens (expires_at);

    CREATE TABLE IF NOT EXISTS security_symbols (
      id_key TEXT PRIMARY KEY,
      symbol TEXT NOT NULL DEFAULT '',
      market TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL DEFAULT '',
      checked_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS instrument_kinds (
      ticker TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      exchange TEXT NOT NULL DEFAULT '',
      basis TEXT NOT NULL DEFAULT '',
      checked_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      terms_accepted_at TEXT NOT NULL DEFAULT '',
      email_verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at);

    CREATE TABLE IF NOT EXISTS billing_subscriptions (
      user_id TEXT PRIMARY KEY,
      stripe_customer_id TEXT,
      stripe_subscription_id TEXT,
      stripe_price_id TEXT,
      stripe_status TEXT,
      current_period_end TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_billing_subscriptions_customer ON billing_subscriptions (stripe_customer_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_billing_subscriptions_subscription
      ON billing_subscriptions (stripe_subscription_id)
      WHERE stripe_subscription_id IS NOT NULL;

    CREATE TABLE IF NOT EXISTS price_dip_alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      ticker TEXT NOT NULL,
      drop_pct_threshold REAL NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      last_triggered_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id),
      UNIQUE(user_id, ticker)
    );

    CREATE INDEX IF NOT EXISTS idx_price_dip_alerts_user_id ON price_dip_alerts (user_id);

    /*
     * Property and other illiquid, manually-valued assets. These are kept in
     * their own table, NOT in holdings, on purpose: they feed the net-worth
     * view only and never the tradeable-portfolio risk engine (VaR, beta,
     * concentration), which is built for daily-priced, tradeable positions.
     */
    CREATE TABLE IF NOT EXISTS other_assets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'property',
      label TEXT NOT NULL,
      value REAL NOT NULL,
      cost_base REAL NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_other_assets_user_id ON other_assets (user_id);
  `);

  // Added after fund_compositions shipped; an existing database needs them or
  // every cached 13F reads as fully covered.
  for (const [column, ddl] of [
    ["coverage_pct", "ALTER TABLE fund_compositions ADD COLUMN coverage_pct REAL;"],
    ["coverage_note", "ALTER TABLE fund_compositions ADD COLUMN coverage_note TEXT NOT NULL DEFAULT '';"],
  ] as const) {
    const present = db
      .prepare("SELECT 1 AS ok FROM pragma_table_info('fund_compositions') WHERE name = ?")
      .get(column) as { ok: number } | undefined;
    if (!present) db.exec(ddl);
  }

  // Added after holdings shipped. Existing rows predate the "is the cost base
  // real?" flag, so they default to 0 (unknown) — P/L is hidden for them until
  // re-imported, which is the honest default (we can't recover whether an old
  // cost base was a real purchase price or a defaulted copy of the value).
  {
    const present = db
      .prepare("SELECT 1 AS ok FROM pragma_table_info('holdings') WHERE name = 'cost_base_known'")
      .get() as { ok: number } | undefined;
    if (!present) db.exec("ALTER TABLE holdings ADD COLUMN cost_base_known INTEGER NOT NULL DEFAULT 0;");
  }

  /*
   * A 13F row cached before coverage existed carries NULL, which the resolver
   * reads as "no limit" and allocates in full — the exact failure this feature
   * is built to avoid, reporting a quarter of Berkshire as all of it. Those
   * rows are dropped so they are fetched again with a coverage figure.
   *
   * A row where coverage genuinely could not be computed stores 0, not NULL,
   * so this only removes the pre-migration ones.
   */
  db.exec("DELETE FROM fund_compositions WHERE route = '13f' AND coverage_pct IS NULL;");

  /*
   * Every cached 13F predates the rule that a 13F filer must actually be in the
   * business of holding securities. A row for an operating company that happens
   * to file one — NVIDIA, which reported $63bn of stakes — splits a direct
   * shareholding into a residual line plus slices of Intel and SpaceX. Dropped
   * so each is resolved again under the SIC check, which keeps Berkshire and
   * declines NVIDIA. Stored once per ticker and cheap to refill.
   */
  const resolverRow = db
    .prepare("SELECT value FROM meta WHERE key = 'fund_resolver_version'")
    .get() as { value?: string } | undefined;
  if (Number(resolverRow?.value ?? 0) < 5) {
    db.exec("DELETE FROM fund_compositions WHERE route = '13f';");
    db.prepare(
      "INSERT INTO meta (key, value) VALUES ('fund_resolver_version', '5') "
      + "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    ).run();
  }

  const hasResolverVersion = db
    .prepare("SELECT 1 AS ok FROM pragma_table_info('fund_resolution_misses') WHERE name = 'resolver_version'")
    .get() as { ok: number } | undefined;
  if (!hasResolverVersion) {
    db.exec("ALTER TABLE fund_resolution_misses ADD COLUMN resolver_version INTEGER NOT NULL DEFAULT 0;");
  }

  const hasPrevCloseColumn = db
    .prepare("SELECT 1 AS ok FROM pragma_table_info('holdings') WHERE name = 'prev_close'")
    .get() as { ok: number } | undefined;

  if (!hasPrevCloseColumn) {
    db.exec("ALTER TABLE holdings ADD COLUMN prev_close REAL NOT NULL DEFAULT 0;");
  }

  const hasSessionOpenColumn = db
    .prepare("SELECT 1 AS ok FROM pragma_table_info('holdings') WHERE name = 'session_open'")
    .get() as { ok: number } | undefined;

  if (!hasSessionOpenColumn) {
    db.exec("ALTER TABLE holdings ADD COLUMN session_open REAL NOT NULL DEFAULT 0;");
  }

  // A snapshot records the portfolio's value on a day. Comparing two of them
  // only means something if they describe the SAME set of holdings: clear a
  // source, or import a different file, and the value jumps for reasons that
  // have nothing to do with the market. Without this, that jump was read as a
  // daily return and reported as a crash — a portfolio that had simply been
  // re-imported showed "return since first snapshot -76%".
  const hasCompositionColumn = db
    .prepare("SELECT 1 AS ok FROM pragma_table_info('snapshots') WHERE name = 'composition'")
    .get() as { ok: number } | undefined;

  if (!hasCompositionColumn) {
    db.exec("ALTER TABLE snapshots ADD COLUMN composition TEXT NOT NULL DEFAULT '';");
  }

  const hasSessionDateColumn = db
    .prepare("SELECT 1 AS ok FROM pragma_table_info('holdings') WHERE name = 'session_date'")
    .get() as { ok: number } | undefined;

  if (!hasSessionDateColumn) {
    db.exec("ALTER TABLE holdings ADD COLUMN session_date TEXT NOT NULL DEFAULT '';");
  }

  const hasTermsAcceptedColumn = db
    .prepare("SELECT 1 AS ok FROM pragma_table_info('users') WHERE name = 'terms_accepted_at'")
    .get() as { ok: number } | undefined;

  if (!hasTermsAcceptedColumn) {
    db.exec("ALTER TABLE users ADD COLUMN terms_accepted_at TEXT NOT NULL DEFAULT '';");
    db.exec("UPDATE users SET terms_accepted_at = created_at WHERE terms_accepted_at = '';");
  }

  const hasEmailVerifiedAtColumn = db
    .prepare("SELECT 1 AS ok FROM pragma_table_info('users') WHERE name = 'email_verified_at'")
    .get() as { ok: number } | undefined;

  if (!hasEmailVerifiedAtColumn) {
    db.exec("ALTER TABLE users ADD COLUMN email_verified_at TEXT;");
    db.exec("UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL;");
  }

  // One-time migration: reset session_open to 0 so that the next price refresh writes the
  // actual market open price from Yahoo Finance (regularMarketOpen) instead of prevClose.
  const hasSessionOpenReset = db
    .prepare("SELECT value FROM meta WHERE key = 'migration_session_open_reset_v1'")
    .get() as { value: string } | undefined;

  if (!hasSessionOpenReset) {
    db.exec("UPDATE holdings SET session_open = 0;");
    db.exec("INSERT OR IGNORE INTO meta (key, value) VALUES ('migration_session_open_reset_v1', '1');");
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS pre_signup_billing (
      email TEXT PRIMARY KEY,
      stripe_customer_id TEXT,
      stripe_subscription_id TEXT,
      stripe_price_id TEXT,
      stripe_status TEXT,
      current_period_end TEXT,
      checkout_completed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_pre_signup_billing_customer ON pre_signup_billing (stripe_customer_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_pre_signup_billing_subscription
      ON pre_signup_billing (stripe_subscription_id)
      WHERE stripe_subscription_id IS NOT NULL;
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      window_start INTEGER NOT NULL
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      read_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, read_at);
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS user_totp (
      user_id TEXT PRIMARY KEY,
      encrypted_secret TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      verified_at TEXT,
      recovery_codes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS totp_challenges (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_totp_challenges_expires_at ON totp_challenges (expires_at);
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_usage (
      user_id TEXT NOT NULL,
      month TEXT NOT NULL,
      call_count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, month),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS processed_webhook_events (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      processed_at TEXT NOT NULL
    );
  `);

  db.exec(`
    -- Per-user inbound alias. Users forward broker confirmations to
    -- <token>@<inbound domain>; the token is the only thing tying an inbound
    -- email to an account, so it is random and rotatable.
    CREATE TABLE IF NOT EXISTS email_ingest_aliases (
      user_id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      rotated_at TEXT
    );

    -- Every inbound email, parsed or not. Kept so a user can see why a
    -- forward did not turn into a trade, and so duplicates are detectable.
    CREATE TABLE IF NOT EXISTS email_ingest_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      received_at TEXT NOT NULL,
      from_address TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      broker TEXT,
      status TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      body_hash TEXT NOT NULL DEFAULT ''
    );

    -- Parsed trades awaiting the user's confirmation. Nothing here touches
    -- holdings until it is explicitly applied.
    CREATE TABLE IF NOT EXISTS email_ingest_trades (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      broker TEXT NOT NULL DEFAULT '',
      side TEXT NOT NULL,
      ticker TEXT NOT NULL,
      units REAL NOT NULL,
      unit_price REAL NOT NULL,
      total REAL,
      brokerage REAL,
      trade_date TEXT,
      currency TEXT NOT NULL DEFAULT 'AUD',
      confirmation TEXT,
      confidence REAL NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '[]'
    );

    CREATE INDEX IF NOT EXISTS idx_ingest_trades_user ON email_ingest_trades(user_id, status);
    CREATE INDEX IF NOT EXISTS idx_ingest_messages_user ON email_ingest_messages(user_id, received_at);
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS trading_memory (
      id TEXT PRIMARY KEY,
      strategy TEXT NOT NULL DEFAULT '',
      lessons TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trading_decisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      user_message TEXT NOT NULL,
      tool_calls TEXT NOT NULL DEFAULT '[]',
      ai_response TEXT NOT NULL,
      model TEXT NOT NULL DEFAULT '',
      equity_usd TEXT,
      cash_usd TEXT,
      outcome_note TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS trading_strategy (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL DEFAULT 'dip_buyer',
      custom_prompt TEXT NOT NULL DEFAULT '',
      enabled INTEGER NOT NULL DEFAULT 0,
      autopilot INTEGER NOT NULL DEFAULT 0,
      max_position_pct REAL NOT NULL DEFAULT 10,
      max_trades_per_run INTEGER NOT NULL DEFAULT 3,
      max_daily_spend_usd REAL NOT NULL DEFAULT 10000,
      market_hours_only INTEGER NOT NULL DEFAULT 1,
      risk_tolerance TEXT NOT NULL DEFAULT 'balanced',
      watchlist TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS strategy_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      trigger TEXT NOT NULL DEFAULT 'cron',
      status TEXT NOT NULL DEFAULT 'ok',
      summary TEXT NOT NULL DEFAULT '',
      assessment TEXT NOT NULL DEFAULT '',
      actions TEXT NOT NULL DEFAULT '[]',
      model TEXT NOT NULL DEFAULT '',
      equity_usd TEXT
    );

    CREATE TABLE IF NOT EXISTS pending_trades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      run_id INTEGER,
      symbol TEXT NOT NULL,
      side TEXT NOT NULL,
      qty REAL NOT NULL,
      est_price REAL,
      reason TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      execute_after TEXT NOT NULL,
      resolved_at TEXT,
      order_id TEXT,
      note TEXT NOT NULL DEFAULT ''
    );
  `);

}

function normalizeSource(value: unknown): DataSource {
  if (value === "super") {
    return "super";
  }

  if (value === "savings") {
    return "savings";
  }

  if (value === "tax") {
    return "tax";
  }

  if (value === "gold") {
    return "gold";
  }

  if (value === "index") {
    return "index";
  }

  if (value === "fund") {
    return "fund";
  }

  if (value === "crypto") {
    return "crypto";
  }

  if (value === "us") {
    return "us";
  }

  return "asx";
}

function sanitizeString(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : fallback;
}

function sanitizeNumber(value: unknown, fallback = 0): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

/**
 * Upper bounds on imported figures.
 *
 * Being finite is not enough. An import may carry up to MAX_HOLDINGS rows, and
 * every `value` is summed into `totalValue`, so values near Number.MAX_VALUE
 * overflow that sum to Infinity. Infinity then spreads through every derived
 * metric — P&L, concentration, VaR, drawdown, the stress scenarios — and
 * JSON.stringify serialises it as `null`. The page does not error; it simply
 * renders blank, which is the worst way for this to fail.
 *
 * A trillion is far above any real holding and low enough that 10,000 of them
 * still sum to 1e16, nowhere near the float ceiling.
 */
const MAX_HOLDING_MAGNITUDE = 1e12;
const MAX_TICKER_LENGTH = 32;
const MAX_TEXT_LENGTH = 128;

/** Finite, within bounds, and never NaN — safe to sum and to divide by. */
function sanitizeBoundedNumber(value: unknown, fallback = 0, { allowNegative = false } = {}): number {
  const numeric = sanitizeNumber(value, fallback);
  const floored = allowNegative ? numeric : Math.max(0, numeric);
  return Math.max(-MAX_HOLDING_MAGNITUDE, Math.min(MAX_HOLDING_MAGNITUDE, floored));
}

/** Trimmed, non-empty, and short enough not to wreck a table cell. */
function sanitizeBoundedString(value: unknown, fallback: string, maxLength: number): string {
  return sanitizeString(value, fallback).slice(0, maxLength);
}

function sanitizeDate(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return new Date().toISOString().slice(0, 10);
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }

  return date.toISOString().slice(0, 10);
}

function readSnapshotRetentionDays(): number {
  const raw = String(process.env.SNAPSHOT_RETENTION_DAYS || "").trim();
  if (!raw) {
    return DEFAULT_SNAPSHOT_RETENTION_DAYS;
  }

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 30) {
    return DEFAULT_SNAPSHOT_RETENTION_DAYS;
  }

  return Math.min(MAX_SNAPSHOT_RETENTION_DAYS, parsed);
}

function sanitizeUserId(userId: string): string {
  const cleaned = userId.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned.length > 0 ? cleaned : LOCAL_USER_ID;
}

function userPrefix(userId: string): string {
  return `${sanitizeUserId(userId)}::`;
}

function userLikePattern(userId: string): string {
  return `${userPrefix(userId)}%`;
}

function scopeKey(userId: string, key: string): string {
  return `${userPrefix(userId)}${key}`;
}

function scopeId(userId: string, value: string): string {
  return `${userPrefix(userId)}${value}`;
}

function unscopeValue(userId: string, value: string): string {
  const prefix = userPrefix(userId);
  return value.startsWith(prefix) ? value.slice(prefix.length) : value;
}

function pruneSnapshotsForUser(db: DatabaseSync, userId: string, retentionDays: number): number {
  if (retentionDays <= 0) {
    return 0;
  }

  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - retentionDays);
  const cutoffDate = cutoff.toISOString().slice(0, 10);
  const prefix = userPrefix(userId);
  const startIndex = prefix.length + 1;

  const result = db
    .prepare("DELETE FROM snapshots WHERE date LIKE ? AND substr(date, ?, 10) < ?")
    .run(userLikePattern(userId), startIndex, cutoffDate) as { changes?: number };

  return Number(result.changes || 0);
}

function sanitizeHolding(raw: PortfolioHolding, source: DataSource, index: number): PortfolioHolding | null {
  const rawValue = sanitizeNumber(raw.value, Number.NaN);
  if (!Number.isFinite(rawValue) || rawValue <= 0) {
    return null;
  }

  const value = sanitizeBoundedNumber(rawValue);

  return {
    id: sanitizeBoundedString(raw.id, `${source}-${index}-${Date.now()}`, MAX_TEXT_LENGTH),
    source,
    account: sanitizeString(
      raw.account,
      source === "super"
        ? "Superannuation"
        : source === "savings"
          ? "Savings Account"
        : source === "tax"
          ? "Tax Records"
        : source === "gold"
          ? "ABC Bullion"
          : source === "index"
            ? "Index Holdings"
            : source === "fund"
              ? "Mutual Funds"
              : source === "crypto"
                ? "Crypto Wallet"
                : source === "us"
                  ? "Global Holdings"
                  : "Brokerage",
    ),
    ticker: sanitizeBoundedString(raw.ticker, "UNKNOWN", MAX_TICKER_LENGTH).toUpperCase(),
    name: sanitizeBoundedString(raw.name, "Unnamed Holding", MAX_TEXT_LENGTH),
    // A negative share count means the parse went wrong, not that the user is
    // short — nothing downstream models a short position. Keep the money,
    // refuse the impossible count.
    units: sanitizeBoundedNumber(raw.units, 0),
    price: sanitizeBoundedNumber(raw.price, 0),
    prevClose: sanitizeBoundedNumber(raw.prevClose, sanitizeBoundedNumber(raw.price, 0)),
    value,
    costBase: sanitizeBoundedNumber(raw.costBase, value),
    costBaseKnown: raw.costBaseKnown === true,
    sector: sanitizeString(
      raw.sector,
      source === "super"
        ? "Super"
        : source === "savings"
          ? "Savings"
        : source === "tax"
          ? "Tax"
        : source === "gold"
          ? "Precious Metals"
          : source === "index"
            ? "Index"
            : source === "fund"
              ? "Mutual Fund"
              : source === "crypto"
                ? "Crypto"
                : source === "us"
                  ? "Equity"
                  : "Equity",
    ),
    reportDate: sanitizeDate(raw.reportDate),
    importedAt: sanitizeString(raw.importedAt, new Date().toISOString()),
  };
}

function getMetaValue(db: DatabaseSync, key: string): string {
  const row = db.prepare("SELECT value FROM meta WHERE key = ?").get(key) as MetaRow | undefined;
  return row?.value ?? "";
}

function setMetaValue(db: DatabaseSync, key: string, value: string): void {
  db.prepare(`
    INSERT INTO meta (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, value);
}

function getScopedMetaValue(db: DatabaseSync, userId: string, key: string): string {
  return getMetaValue(db, scopeKey(userId, key));
}

function setScopedMetaValue(db: DatabaseSync, userId: string, key: string, value: string): void {
  setMetaValue(db, scopeKey(userId, key), value);
}

function normalizeEmail(email: string): string {
  return sanitizeString(email, "").toLowerCase();
}

function normalizeTicker(value: string): string {
  return sanitizeString(value, "")
    .toUpperCase()
    .replace(/[^A-Z0-9._-]/g, "")
    .slice(0, 20);
}

const ASX_SYMBOL_ALIASES: Record<string, string> = {
  XJO: "^AXJO",
  AXJO: "^AXJO",
  ASX200: "^AXJO",
  AORD: "^AORD",
  ALLORDS: "^AORD",
};

function normalizeListedTicker(rawTicker: string): string {
  let clean = sanitizeString(rawTicker, "").toUpperCase();
  if (!clean) {
    return "";
  }

  clean = clean
    .replace(/^ASXCODE[:/\s-]+/, "")
    .replace(/^ASX[:/\s-]+/, "")
    .replace(/^AU[:/\s-]+/, "")
    .replace(/\s+/g, "")
    .replace(/\.AX$/, "");

  const alias = ASX_SYMBOL_ALIASES[clean];
  if (alias) {
    return alias;
  }

  if (clean.startsWith("^")) {
    return clean;
  }

  if (clean.includes("-") || clean.includes("=")) {
    return "";
  }

  if (["UNKNOWN", "CASH", "AUD", "SUPERCASH"].includes(clean)) {
    return "";
  }

  return clean.replace(/[^A-Z0-9.]/g, "");
}

function isLikelyAsxListedTicker(ticker: string): boolean {
  const normalized = normalizeListedTicker(ticker);
  if (!normalized) {
    return false;
  }

  if (normalized.startsWith("^")) {
    return true;
  }

  return /^[A-Z0-9]{2,6}$/.test(normalized);
}

function getHoldingPricingDescriptor(holding: {
  source: string;
  ticker: string;
  name?: string;
  sector?: string;
}): { mode: "live" | "daily" | "file"; label: string; refreshableTicker: string | null } {
  const source = normalizeSource(holding.source);
  const listedTicker = normalizeListedTicker(holding.ticker);
  const isListed = isLikelyAsxListedTicker(holding.ticker);

  switch (source) {
    case "asx":
      return {
        mode: isListed ? "live" : "file",
        label: isListed ? "Live" : "From uploaded report",
        refreshableTicker: isListed ? listedTicker : null,
      };
    case "us": {
      const usListed = isLikelyUsListedTicker(holding.ticker);
      return {
        mode: usListed ? "live" : "file",
        label: usListed ? "Live (USD→AUD)" : "From uploaded report",
        refreshableTicker: usListed ? listedTicker : null,
      };
    }
    case "index":
    case "fund":
    case "super":
      return {
        mode: isListed ? "live" : "daily",
        label: isListed ? "Live" : "Daily priced",
        refreshableTicker: isListed ? listedTicker : null,
      };
    case "crypto":
      return {
        mode: holding.ticker ? "live" : "file",
        label: holding.ticker ? "Live" : "From uploaded report",
        refreshableTicker: holding.ticker ? sanitizeString(holding.ticker, "").toUpperCase() : null,
      };
    case "gold":
      return {
        mode: "live",
        label: "Live",
        refreshableTicker: sanitizeString(holding.ticker, "").toUpperCase() || "XAU",
      };
    case "savings":
    case "tax":
    default:
      return {
        mode: "file",
        label: "From uploaded report",
        refreshableTicker: null,
      };
  }
}

function toSydneyDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Sydney",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function resetSessionMoversForUserDate(db: DatabaseSync, userId: string, sessionDate: string): number {
  // Set session_open = 0 (sentinel) on date rollover so the first price update of the new day
  // can write the actual market open price from Yahoo Finance.
  const result = db.prepare(`
    UPDATE holdings
    SET
      session_open = 0,
      session_date = ?
    WHERE id LIKE ? AND price > 0 AND COALESCE(session_date, '') <> ?
  `).run(sessionDate, userLikePattern(userId), sessionDate) as { changes?: number };

  return Number(result.changes || 0);
}

function toPublicUser(row: UserRow): AuthPublicUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at,
  };
}

function toYahooSymbol(ticker: string): string {
  const clean = normalizeListedTicker(ticker);
  if (clean.length === 0) {
    return clean;
  }

  if (clean.startsWith("^") || clean.includes(".")) {
    return clean;
  }

  return `${clean}.AX`;
}

function toCryptoYahooSymbol(ticker: string): string {
  const clean = ticker.trim().toUpperCase();
  if (clean.length === 0) {
    return clean;
  }

  if (clean.includes("-")) {
    return clean;
  }

  if (clean.endsWith("USD") && clean.length > 3) {
    return `${clean.slice(0, -3)}-USD`;
  }

  return `${clean}-USD`;
}

function toUsYahooSymbol(ticker: string): string {
  const clean = normalizeListedTicker(ticker);
  // US tickers are used as-is on Yahoo Finance (AAPL, TSLA, BRK.B, ^GSPC, etc.)
  return clean;
}

function isLikelyUsListedTicker(ticker: string): boolean {
  const normalized = normalizeListedTicker(ticker);
  if (!normalized) {
    return false;
  }

  if (normalized.startsWith("^")) {
    return true;
  }

  // Standard NYSE/NASDAQ format: 1–5 letters, optional class suffix (BRK.B, BF.B)
  return /^[A-Z]{1,5}(\.[A-Z]{1,3})?$/.test(normalized);
}

function detectBullionMetal(holding: { name: string; ticker: string; sector: string }): "gold" | "silver" {
  const text = `${holding.name} ${holding.ticker} ${holding.sector}`.toLowerCase();
  if (text.includes("silver") || /(^|\W)ag(\W|$)/.test(text)) {
    return "silver";
  }

  return "gold";
}

function extractAsxQuote(result: YahooChartResult | undefined): AsxQuoteData {
  const regular = sanitizeNumber(result?.meta?.regularMarketPrice, Number.NaN);
  const marketOpen = sanitizeNumber(result?.meta?.regularMarketOpen, Number.NaN);

  const closes = result?.indicators?.quote?.[0]?.close ?? [];
  const validCloses = closes
    .map((value) => sanitizeNumber(value, Number.NaN))
    .filter((value) => Number.isFinite(value) && value > 0);

  const latestClose = validCloses.length > 0 ? validCloses[validCloses.length - 1] : null;
  const seriesPrevClose = previousCloseFromCloses(validCloses);

  const metaPrevClose = sanitizeNumber(result?.meta?.previousClose, Number.NaN);
  const chartPrevClose = sanitizeNumber(result?.meta?.chartPreviousClose, Number.NaN);

  return {
    price: Number.isFinite(regular) && regular > 0 ? regular : latestClose,
    /*
     * The series first. chartPreviousClose is the close before the requested
     * range, not yesterday's — at the 5d range this fetcher uses, that is about
     * six trading days back, and on BHP it reported +1.54% where the real day
     * was -2.02%: wrong size and wrong sign. This value is written to every
     * holding, so it reaches the day-change figure, the ticker and the holdings
     * table. See src/lib/yahoo-quote.ts.
     */
    prevClose:
      seriesPrevClose != null
        ? seriesPrevClose
        : Number.isFinite(metaPrevClose) && metaPrevClose > 0
          ? metaPrevClose
          : Number.isFinite(chartPrevClose) && chartPrevClose > 0
            ? chartPrevClose
            : null,
    openPrice: Number.isFinite(marketOpen) && marketOpen > 0 ? marketOpen : null,
  };
}

function extractDatedCloseSeries(result: YahooChartResult | undefined): DatedPricePoint[] {
  const timestamps = result?.timestamp ?? [];
  const adjustedCloses = result?.indicators?.adjclose?.[0]?.adjclose ?? [];
  const closes = result?.indicators?.quote?.[0]?.close ?? [];
  const preferredSeries = adjustedCloses.length > 0 ? adjustedCloses : closes;
  const pointCount = Math.min(timestamps.length, preferredSeries.length);
  const points: DatedPricePoint[] = [];

  for (let i = 0; i < pointCount; i += 1) {
    const timestamp = Number(timestamps[i]);
    const close = sanitizeNumber(preferredSeries[i], Number.NaN);
    if (!Number.isFinite(timestamp) || timestamp <= 0 || !Number.isFinite(close) || close <= 0) {
      continue;
    }

    const date = new Date(timestamp * 1000).toISOString().slice(0, 10);
    points.push({ date, close });
  }

  return points;
}

async function fetchAsxQuoteFromYahoo(ticker: string): Promise<AsxQuoteData | null> {
  const symbol = toYahooSymbol(ticker);
  return fetchYahooQuoteBySymbol(symbol);
}

async function fetchCryptoQuoteFromYahoo(ticker: string): Promise<AsxQuoteData | null> {
  const symbol = toCryptoYahooSymbol(ticker);
  if (!symbol) {
    return null;
  }

  return fetchYahooQuoteBySymbol(symbol);
}

async function fetchBullionSpotFromYahoo(metal: "gold" | "silver"): Promise<AsxQuoteData | null> {
  const commoditySymbol = metal === "gold" ? "XAUUSD=X" : "XAGUSD=X";
  const commodityQuote = await fetchYahooQuoteBySymbol(commoditySymbol);
  const audUsdQuote = await fetchYahooQuoteBySymbol("AUDUSD=X");

  const commodityPrice = sanitizeNumber(commodityQuote?.price, Number.NaN);
  const commodityPrevClose = sanitizeNumber(commodityQuote?.prevClose, commodityPrice);
  const commodityOpenPrice = sanitizeNumber(commodityQuote?.openPrice, Number.NaN);
  const audUsd = sanitizeNumber(audUsdQuote?.price, Number.NaN);
  const audUsdPrevClose = sanitizeNumber(audUsdQuote?.prevClose, audUsd);
  const audUsdOpenPrice = sanitizeNumber(audUsdQuote?.openPrice, Number.NaN);

  if (!Number.isFinite(commodityPrice) || commodityPrice <= 0 || !Number.isFinite(audUsd) || audUsd <= 0) {
    return null;
  }

  const priceAud = commodityPrice / audUsd;
  const prevCloseAud =
    Number.isFinite(commodityPrevClose) &&
    commodityPrevClose > 0 &&
    Number.isFinite(audUsdPrevClose) &&
    audUsdPrevClose > 0
      ? commodityPrevClose / audUsdPrevClose
      : priceAud;
  const openPriceAud =
    Number.isFinite(commodityOpenPrice) &&
    commodityOpenPrice > 0 &&
    Number.isFinite(audUsdOpenPrice) &&
    audUsdOpenPrice > 0
      ? commodityOpenPrice / audUsdOpenPrice
      : null;

  return {
    price: priceAud,
    prevClose: prevCloseAud,
    openPrice: openPriceAud,
  };
}

async function fetchUsQuoteFromYahoo(ticker: string): Promise<AsxQuoteData | null> {
  const symbol = toUsYahooSymbol(ticker);
  if (!symbol) {
    return null;
  }

  return fetchYahooQuoteBySymbol(symbol);
}

async function fetchUsSeriesFromYahoo(ticker: string, range: string): Promise<DatedPricePoint[] | null> {
  const symbol = toUsYahooSymbol(ticker);
  if (!symbol) {
    return null;
  }

  return fetchYahooSeriesBySymbol(symbol, range);
}

async function yahooFetchWithRetry(url: string, signal: AbortSignal): Promise<Response | null> {
  const delays = [1000, 2000];
  let attempt = 0;
  while (true) {
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; SPECTRE/1.0)",
        Accept: "application/json",
      },
    });
    if (response.ok) {
      return response;
    }
    // Retry on rate-limit or server errors
    if ((response.status === 429 || response.status >= 500) && attempt < delays.length) {
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
      attempt++;
      continue;
    }
    return null;
  }
}

async function fetchYahooQuoteBySymbol(symbol: string): Promise<AsxQuoteData | null> {
  if (!symbol) {
    return null;
  }

  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await yahooFetchWithRetry(url, controller.signal);
    if (!response) {
      return null;
    }
    const payload = (await response.json()) as YahooChartResponse;
    return extractAsxQuote(payload.chart?.result?.[0]);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchYahooSeriesBySymbol(symbol: string, range: string): Promise<DatedPricePoint[] | null> {
  if (!symbol) {
    return null;
  }

  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=${encodeURIComponent(range)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await yahooFetchWithRetry(url, controller.signal);
    if (!response) {
      return null;
    }
    const payload = (await response.json()) as YahooChartResponse;
    const series = extractDatedCloseSeries(payload.chart?.result?.[0]);
    return series.length >= 2 ? series : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchAsxSeriesFromYahoo(ticker: string, range: string): Promise<DatedPricePoint[] | null> {
  const symbol = toYahooSymbol(ticker);
  if (!symbol) {
    return null;
  }

  return fetchYahooSeriesBySymbol(symbol, range);
}

async function fetchCryptoSeriesFromYahoo(ticker: string, range: string): Promise<DatedPricePoint[] | null> {
  const symbol = toCryptoYahooSymbol(ticker);
  if (!symbol) {
    return null;
  }

  return fetchYahooSeriesBySymbol(symbol, range);
}

async function fetchAsx200SeriesFromYahoo(range: string): Promise<DatedPricePoint[] | null> {
  return fetchYahooSeriesBySymbol("^AXJO", range);
}

/*
 * One currency, before anything is blended.
 *
 * Holdings are valued in AUD — the price refresh converts US positions through
 * AUD/USD already — but the return series feeding the risk figures were taken
 * raw: an Australian portfolio with a fifth of its money in US shares had that
 * fifth's weight in AUD and its daily return in USD, and the two were summed.
 * The missing piece is the currency's own movement, which for AUD/USD runs
 * around 8-10% annualised, so the portfolio's volatility and VaR were
 * understated by whatever that contributes rather than by nothing.
 *
 * It also has to be right before a fund can be decomposed into its holdings.
 * Deriving a fund's unpriced tail by subtracting its priced constituents only
 * works if both sides are quoted in the same currency; otherwise the FX moves
 * land in the residual and the tail series becomes noise.
 */
function convertSeriesToAud(
  usdSeries: readonly DatedPricePoint[],
  audUsdByDate: ReadonlyMap<string, number>,
): DatedPricePoint[] {
  const out: DatedPricePoint[] = [];
  for (const point of usdSeries) {
    const rate = audUsdByDate.get(point.date);
    // A day the FX series does not cover is dropped rather than carried at the
    // wrong rate. Date alignment downstream already handles a shorter series.
    if (rate == null || !Number.isFinite(rate) || rate <= 0) continue;
    // AUDUSD=X is USD per AUD, so USD / rate gives AUD.
    out.push({ date: point.date, close: point.close / rate });
  }
  return out;
}

/** AUD/USD daily closes, keyed by date. Empty when the series is unavailable. */
async function fetchAudUsdByDate(range: string): Promise<Map<string, number>> {
  const series = await fetchYahooSeriesBySymbol("AUDUSD=X", range);
  const out = new Map<string, number>();
  for (const point of series ?? []) {
    if (Number.isFinite(point.close) && point.close > 0) out.set(point.date, point.close);
  }
  return out;
}

function calculateReturnsFromPrices(prices: DatedPricePoint[]): DatedReturnPoint[] {
  const returns: DatedReturnPoint[] = [];

  for (let i = 1; i < prices.length; i += 1) {
    const prev = prices[i - 1]?.close;
    const current = prices[i]?.close;
    const date = prices[i]?.date;

    if (prev > 0 && Number.isFinite(prev) && Number.isFinite(current) && date) {
      returns.push({ date, value: current / prev - 1 });
    }
  }

  return returns;
}

function cleanReturnsForRisk(returns: DatedReturnPoint[]): DatedReturnPoint[] {
  const finiteReturns = returns.filter((point) => Number.isFinite(point.value));
  if (finiteReturns.length <= 2) {
    return finiteReturns;
  }

  const withoutSpikes = finiteReturns.filter((point) => Math.abs(point.value) <= 0.4);
  if (withoutSpikes.length <= 2) {
    return withoutSpikes;
  }

  if (withoutSpikes.length >= 30) {
    const winsorized = winsorize(withoutSpikes.map((point) => point.value), 0.01, 0.99);
    return withoutSpikes.map((point, index) => ({ date: point.date, value: winsorized[index] }));
  }

  return withoutSpikes;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);

  if (lower === upper) {
    return sorted[lower];
  }

  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

function stdDev(values: number[]): number {
  if (values.length < 2) {
    return 0;
  }

  const mean = values.reduce((acc, value) => acc + value, 0) / values.length;
  const variance = values.reduce((acc, value) => acc + (value - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(Math.max(0, variance));
}

function expectedShortfall95(returns: number[]): number | null {
  if (returns.length < 20) {
    return null;
  }

  const cutoff = percentile(returns, 0.05);
  const tail = returns.filter((value) => value <= cutoff);
  if (tail.length === 0) {
    return null;
  }

  return tail.reduce((acc, value) => acc + value, 0) / tail.length;
}

function winsorize(values: number[], lowerP: number, upperP: number): number[] {
  const lower = percentile(values, lowerP);
  const upper = percentile(values, upperP);

  return values.map((value) => {
    if (value < lower) {
      return lower;
    }
    if (value > upper) {
      return upper;
    }
    return value;
  });
}

function calcSkewness(values: number[]): number {
  if (values.length < 3) return 0;
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const m2 = values.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  const m3 = values.reduce((a, b) => a + (b - mean) ** 3, 0) / n;
  const sigma = Math.sqrt(m2);
  return sigma > 0 ? m3 / sigma ** 3 : 0;
}

function calcExcessKurtosis(values: number[]): number {
  if (values.length < 4) return 0;
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const m2 = values.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  const m4 = values.reduce((a, b) => a + (b - mean) ** 4, 0) / n;
  return m2 > 0 ? m4 / m2 ** 2 - 3 : 0;
}

// Returns VaR as a positive fraction (e.g. 0.02 = 2% daily loss)
function cornishFisherVar95(returns: number[]): number | null {
  const vals = returns.filter(Number.isFinite);
  if (vals.length < 10) return null;
  const n = vals.length;
  const mean = vals.reduce((a, b) => a + b, 0) / n;
  const sigma = stdDev(vals);
  if (sigma <= 0) return null;
  const s = calcSkewness(vals);
  const k = calcExcessKurtosis(vals);
  const z = -1.6449; // 5th percentile z-score
  // Cornish-Fisher expansion
  const zCF = z + (z ** 2 - 1) * s / 6 + (z ** 3 - 3 * z) * k / 24 - (2 * z ** 3 - 5 * z) * s ** 2 / 36;
  return -(mean + zCF * sigma);
}

function calcCorrelationMatrix(
  returnsByTicker: Map<string, Map<string, number>>,
  valueByTicker: Map<string, { value: number; label: string }>,
  selectedDates: string[],
  maxTickers = 10,
): { tickers: string[]; matrix: number[][] } | null {
  const sortedKeys = Array.from(returnsByTicker.keys())
    .sort((a, b) => (valueByTicker.get(b)?.value || 0) - (valueByTicker.get(a)?.value || 0))
    .slice(0, maxTickers);
  if (sortedKeys.length < 2) return null;
  const tickers = sortedKeys.map((k) => valueByTicker.get(k)?.label || k);
  const returnArrays = sortedKeys.map((k) => {
    const map = returnsByTicker.get(k)!;
    return selectedDates.map((d) => map.get(d) ?? 0);
  });
  const n = sortedKeys.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0) as number[]);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      if (i === j) {
        matrix[i][j] = 1;
      } else {
        const cov = covariance(returnArrays[i], returnArrays[j]);
        const sigI = stdDev(returnArrays[i]);
        const sigJ = stdDev(returnArrays[j]);
        const corr = cov != null && sigI > 0 && sigJ > 0 ? Math.max(-1, Math.min(1, cov / (sigI * sigJ))) : 0;
        matrix[i][j] = corr;
        matrix[j][i] = corr;
      }
    }
  }
  return { tickers, matrix };
}

function intersectReturnDates(returnsByTicker: Map<string, Map<string, number>>): string[] {
  let commonDates: Set<string> | null = null;

  for (const returnMap of returnsByTicker.values()) {
    const dateSet = new Set(returnMap.keys());
    if (commonDates == null) {
      commonDates = dateSet;
      continue;
    }

    commonDates = new Set(Array.from(commonDates).filter((date) => dateSet.has(date)));
  }

  if (commonDates == null) {
    return [];
  }

  return Array.from(commonDates).sort((a, b) => a.localeCompare(b));
}

function covariance(a: number[], b: number[]): number | null {
  if (a.length < 2 || b.length < 2 || a.length !== b.length) {
    return null;
  }

  const meanA = a.reduce((acc, value) => acc + value, 0) / a.length;
  const meanB = b.reduce((acc, value) => acc + value, 0) / b.length;
  let acc = 0;

  for (let i = 0; i < a.length; i += 1) {
    acc += (a[i] - meanA) * (b[i] - meanB);
  }

  return acc / (a.length - 1);
}

function calcMaxDrawdownFromReturns(returns: number[]): number {
  if (returns.length === 0) {
    return 0;
  }

  let peak = 1;
  let current = 1;
  let maxDrawdown = 0;

  for (const dailyReturn of returns) {
    current *= 1 + dailyReturn;
    if (current > peak) {
      peak = current;
    }

    const drawdown = peak > 0 ? (peak - current) / peak : 0;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
    }
  }

  return maxDrawdown;
}

function buildSyntheticPriceSeriesFromReturns(returns: number[], startingValue: number): number[] {
  if (!returns.length || !Number.isFinite(startingValue) || startingValue <= 0) {
    return [];
  }

  const series: number[] = [startingValue];
  let current = startingValue;

  for (const dailyReturn of returns) {
    if (!Number.isFinite(dailyReturn)) {
      continue;
    }
    current *= 1 + dailyReturn;
    if (!Number.isFinite(current) || current <= 0) {
      continue;
    }
    series.push(current);
  }

  return series;
}

function computeRsi(values: number[], period = 14): number | null {
  const closes = values.filter(Number.isFinite);
  if (closes.length <= period) {
    return null;
  }

  const start = Math.max(1, closes.length - period);
  let gains = 0;
  let losses = 0;

  for (let i = start; i < closes.length; i += 1) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) gains += change;
    if (change < 0) losses += Math.abs(change);
  }

  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0 && avgGain === 0) return 50;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

function computeStochastic(values: number[], period = 14): number | null {
  const closes = values.filter(Number.isFinite);
  if (closes.length < period) {
    return null;
  }

  const window = closes.slice(-period);
  const lowest = Math.min(...window);
  const highest = Math.max(...window);
  const current = closes[closes.length - 1];

  if (!Number.isFinite(lowest) || !Number.isFinite(highest) || !Number.isFinite(current)) {
    return null;
  }

  if (highest === lowest) {
    return 50;
  }

  return Math.max(0, Math.min(100, ((current - lowest) / (highest - lowest)) * 100));
}

function computeObvProxy(values: number[]): { value: number | null; trend: string | null } {
  const closes = values.filter(Number.isFinite);
  if (closes.length < 2) {
    return { value: null, trend: null };
  }

  let obv = 0;
  const series = [0];

  for (let i = 1; i < closes.length; i += 1) {
    const prev = closes[i - 1];
    const current = closes[i];
    const flowMagnitude = Math.abs(current - prev);
    if (current > prev) obv += flowMagnitude;
    if (current < prev) obv -= flowMagnitude;
    series.push(obv);
  }

  const lookback = Math.min(5, series.length - 1);
  const trendDelta = lookback > 0 ? series[series.length - 1] - series[series.length - 1 - lookback] : 0;
  const trend =
    trendDelta > 0 ? "Rising buying pressure" : trendDelta < 0 ? "Falling buying pressure" : "Flat flow";

  return { value: obv, trend };
}

export function countUserHoldings(userId: string): number {
  const db = getDb();
  const row = db
    .prepare("SELECT COUNT(*) AS cnt FROM holdings WHERE id LIKE ?")
    .get(userLikePattern(userId)) as { cnt: number };
  return row?.cnt ?? 0;
}

export function readPortfolioState(userId = LOCAL_USER_ID): PortfolioState {
  const db = getDb();
  const scopedPattern = userLikePattern(userId);

  const holdingRows = db
    .prepare(`
      SELECT id, source, account, ticker, name, units, price, prev_close, session_open, session_date, value, cost_base, cost_base_known, sector, report_date, imported_at
      FROM holdings
      WHERE id LIKE ?
      ORDER BY value DESC, ticker ASC
    `)
    .all(scopedPattern) as HoldingRow[];

  const snapshotRows = db
    .prepare(`
      SELECT date, value, composition
      FROM snapshots
      WHERE date LIKE ?
      ORDER BY date ASC
    `)
    .all(scopedPattern) as SnapshotRow[];

  return {
    holdings: holdingRows.map((row) => {
      const pricing = getHoldingPricingDescriptor({
        source: row.source,
        ticker: row.ticker,
        name: row.name,
        sector: row.sector,
      });

      return {
        id: unscopeValue(userId, row.id),
        source: normalizeSource(row.source),
        account: row.account,
        ticker: row.ticker,
        name: row.name,
        units: sanitizeNumber(row.units),
        price: sanitizeNumber(row.price),
        prevClose: sanitizeNumber(row.prev_close),
        sessionOpen: sanitizeNumber(row.session_open),
        value: sanitizeNumber(row.value),
        costBase: sanitizeNumber(row.cost_base),
        costBaseKnown: Number(row.cost_base_known) === 1,
        sector: row.sector,
        reportDate: row.report_date,
        importedAt: row.imported_at,
        pricingMode: pricing.mode,
        pricingLabel: pricing.label,
      };
    }),
    snapshots: snapshotRows.map((row) => ({
      date: unscopeValue(userId, row.date),
      value: sanitizeNumber(row.value),
      composition: row.composition || "",
    })),
    updatedAt: getScopedMetaValue(db, userId, UPDATED_AT_KEY),
    lastPriceRefreshAt: getScopedMetaValue(db, userId, LAST_PRICE_REFRESH_KEY),
  };
}

/**
 * What the portfolio was made of when a snapshot was taken.
 *
 * Two snapshots are only comparable as a market return if they describe the
 * same holdings. This is the cheap way to know: a sorted list of every
 * source:ticker in the book. Change the composition — clear a source, import a
 * different file, add an account — and the fingerprint changes, so the value
 * jump between them can be skipped rather than reported as a day's performance.
 */
function compositionFingerprint(db: DatabaseSync, userId: string): string {
  const rows = db
    .prepare("SELECT source, ticker, units FROM holdings WHERE id LIKE ? ORDER BY source, ticker")
    .all(userLikePattern(userId)) as Array<{ source: string; ticker: string; units: number }>;
  // Units are part of the fingerprint, not just the ticker set. Buying more of
  // something already held leaves the tickers identical while the value jumps,
  // and that jump is a contribution, not performance. A price move changes the
  // value and leaves units alone, so genuine returns still compare cleanly.
  return rows
    .map((row) => `${row.source}:${row.ticker}:${sanitizeNumber(row.units, 0)}`)
    .join("|");
}

/**
 * Every row failed validation. That is a problem with what was sent, not with
 * the server, so callers should answer 422 and say which column to look at —
 * not 500 "something went wrong", which tells the user nothing and puts a
 * false alarm in the error tracker.
 */
export class NoValidHoldingsError extends Error {
  readonly rowsReceived: number;

  constructor(rowsReceived: number) {
    super(
      rowsReceived === 0
        ? "No holdings were provided."
        : `None of the ${rowsReceived} row(s) had a usable value. Each holding needs a positive "value" — check that the value column parsed as a number.`,
    );
    this.name = "NoValidHoldingsError";
    this.rowsReceived = rowsReceived;
  }
}

/**
 * Replace a workspace's value history with a given series.
 *
 * Only the demo needs this: an import records one point, and a risk engine
 * cannot say anything about volatility or drawdown from one point. A real
 * account builds its history by existing over time, which a visitor evaluating
 * the product in ninety seconds cannot do.
 */
export function writeSnapshotSeries(
  userId: string,
  series: ReadonlyArray<{ date: string; value: number }>,
): void {
  const db = getDb();
  db.prepare("DELETE FROM snapshots WHERE date LIKE ?").run(userLikePattern(userId));

  const insert = db.prepare(
    "INSERT INTO snapshots (date, value, composition) VALUES (?, ?, ?) "
    + "ON CONFLICT(date) DO UPDATE SET value = excluded.value",
  );
  for (const point of series) {
    const value = sanitizeBoundedNumber(point.value, 0);
    if (!(value > 0)) continue;
    insert.run(scopeId(userId, point.date), value, "");
  }
}

export function saveImport(userId: string, source: DataSource, holdings: PortfolioHolding[]): PortfolioState {
  const db = getDb();
  const normalizedSource: DataSource = normalizeSource(source);
  const scopedPattern = userLikePattern(userId);

  const cleanedHoldings = holdings
    .map((holding, index) => sanitizeHolding(holding, normalizedSource, index))
    .filter((holding): holding is PortfolioHolding => Boolean(holding));

  if (cleanedHoldings.length === 0) {
    throw new NoValidHoldingsError(holdings.length);
  }

  const nowIso = new Date().toISOString();
  const sessionDate = toSydneyDateKey(new Date(nowIso));
  const scopedSnapshotAt = scopeId(userId, nowIso);

  db.exec("BEGIN IMMEDIATE");

  try {
    db.prepare("DELETE FROM holdings WHERE source = ? AND id LIKE ?").run(normalizedSource, scopedPattern);

    const insert = db.prepare(`
      INSERT INTO holdings (
        id, source, account, ticker, name, units, price, prev_close, session_open, session_date, value, cost_base, cost_base_known, sector, report_date, imported_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const holding of cleanedHoldings) {
      insert.run(
        scopeId(userId, holding.id),
        holding.source,
        holding.account,
        holding.ticker,
        holding.name,
        holding.units,
        holding.price,
        sanitizeNumber(holding.prevClose, holding.price),
        sanitizeNumber(holding.sessionOpen, 0),
        sessionDate,
        holding.value,
        holding.costBase,
        holding.costBaseKnown ? 1 : 0,
        holding.sector,
        holding.reportDate,
        holding.importedAt,
      );
    }

    const totalRow = db
      .prepare("SELECT COALESCE(SUM(value), 0) AS total_value FROM holdings WHERE id LIKE ?")
      .get(scopedPattern) as { total_value: number };

    db.prepare(`
      INSERT INTO snapshots (date, value, composition)
      VALUES (?, ?, ?)
      ON CONFLICT(date) DO UPDATE SET value = excluded.value, composition = excluded.composition
    `).run(
      scopedSnapshotAt,
      sanitizeNumber(totalRow.total_value),
      compositionFingerprint(db, userId),
    );

    pruneSnapshotsForUser(db, userId, SNAPSHOT_RETENTION_DAYS);

    setScopedMetaValue(db, userId, UPDATED_AT_KEY, nowIso);

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return readPortfolioState(userId);
}

/**
 * Like saveImport, but each holding carries its own, individually-classified
 * source — an "auto" import where the AI (or a fallback heuristic) decided what
 * every holding is. Merges rather than replacing: only the holdings being
 * (re)imported are swapped out, matched by ticker across every category, and
 * everything else is kept. A single file of stocks + crypto + super lands in the
 * right categories in one transaction with one snapshot, and importing one more
 * holding never wipes a category or double-counts a ticker that moved category.
 */
export function saveImportMulti(userId: string, holdings: PortfolioHolding[]): PortfolioState {
  const db = getDb();
  const scopedPattern = userLikePattern(userId);

  const cleanedHoldings = holdings
    .map((holding, index) => sanitizeHolding(holding, normalizeSource(holding.source), index))
    .filter((holding): holding is PortfolioHolding => Boolean(holding));

  if (cleanedHoldings.length === 0) {
    throw new NoValidHoldingsError(holdings.length);
  }

  const nowIso = new Date().toISOString();
  const sessionDate = toSydneyDateKey(new Date(nowIso));
  const scopedSnapshotAt = scopeId(userId, nowIso);

  db.exec("BEGIN IMMEDIATE");

  try {
    // Merge, don't bucket-replace. Remove only the holdings being (re)imported,
    // matched by ticker across every category, then insert the new rows. This
    // keeps unrelated holdings intact (no wiped categories) and guarantees a
    // ticker can't end up counted in two categories if classification differs
    // between imports (no doubled values).
    const delByTicker = db.prepare("DELETE FROM holdings WHERE ticker = ? AND id LIKE ?");
    const incomingTickers = Array.from(new Set(cleanedHoldings.map((holding) => holding.ticker)));
    for (const ticker of incomingTickers) {
      delByTicker.run(ticker, scopedPattern);
    }

    const insert = db.prepare(`
      INSERT INTO holdings (
        id, source, account, ticker, name, units, price, prev_close, session_open, session_date, value, cost_base, cost_base_known, sector, report_date, imported_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const holding of cleanedHoldings) {
      insert.run(
        scopeId(userId, holding.id),
        holding.source,
        holding.account,
        holding.ticker,
        holding.name,
        holding.units,
        holding.price,
        sanitizeNumber(holding.prevClose, holding.price),
        sanitizeNumber(holding.sessionOpen, 0),
        sessionDate,
        holding.value,
        holding.costBase,
        holding.costBaseKnown ? 1 : 0,
        holding.sector,
        holding.reportDate,
        holding.importedAt,
      );
    }

    const totalRow = db
      .prepare("SELECT COALESCE(SUM(value), 0) AS total_value FROM holdings WHERE id LIKE ?")
      .get(scopedPattern) as { total_value: number };

    db.prepare(`
      INSERT INTO snapshots (date, value, composition)
      VALUES (?, ?, ?)
      ON CONFLICT(date) DO UPDATE SET value = excluded.value, composition = excluded.composition
    `).run(
      scopedSnapshotAt,
      sanitizeNumber(totalRow.total_value),
      compositionFingerprint(db, userId),
    );

    pruneSnapshotsForUser(db, userId, SNAPSHOT_RETENTION_DAYS);
    setScopedMetaValue(db, userId, UPDATED_AT_KEY, nowIso);

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return readPortfolioState(userId);
}

export async function refreshAsxPrices(userId: string): Promise<PriceRefreshResult> {
  const db = getDb();
  const scopedPattern = userLikePattern(userId);
  const now = new Date();
  const nowIso = now.toISOString();
  const sessionDate = toSydneyDateKey(now);

  const asxLikeRows = db
    .prepare(`
      SELECT ticker, units, source, name, sector
      FROM holdings
      WHERE source IN ('asx', 'index', 'fund', 'super') AND id LIKE ?
    `)
    .all(scopedPattern) as (HoldingTickerRow & { source: string; name: string; sector: string })[];

  const cryptoRows = db
    .prepare(`
      SELECT ticker, units
      FROM holdings
      WHERE source = 'crypto' AND id LIKE ?
    `)
    .all(scopedPattern) as HoldingTickerRow[];

  const bullionRows = db
    .prepare(`
      SELECT id, ticker, name, sector, units
      FROM holdings
      WHERE source = 'gold' AND id LIKE ?
    `)
    .all(scopedPattern) as BullionHoldingRow[];

  const usRows = db
    .prepare(`
      SELECT ticker, units, source, name, sector
      FROM holdings
      WHERE source = 'us' AND id LIKE ?
    `)
    .all(scopedPattern) as (HoldingTickerRow & { source: string; name: string; sector: string })[];

  const asxLikeTickerRows = new Map<string, Array<{ source: DataSource; rawTicker: string }>>();
  for (const row of asxLikeRows) {
    const pricing = getHoldingPricingDescriptor(row);
    const ticker = pricing.refreshableTicker;
    if (pricing.mode !== "live" || !ticker) {
      continue;
    }

    if (!asxLikeTickerRows.has(ticker)) {
      asxLikeTickerRows.set(ticker, []);
    }
    asxLikeTickerRows.get(ticker)!.push({
      source: normalizeSource(row.source),
      rawTicker: row.ticker,
    });
  }
  const uniqueAsxLikeTickers = Array.from(asxLikeTickerRows.keys());

  const uniqueCryptoTickers = Array.from(
    new Set(
      cryptoRows
        .map((row) => sanitizeString(row.ticker, "").toUpperCase())
        .filter((ticker) => ticker.length > 0),
    ),
  );

  const usTickerRows = new Map<string, Array<{ rawTicker: string }>>();
  for (const row of usRows) {
    const pricing = getHoldingPricingDescriptor(row);
    const ticker = pricing.refreshableTicker;
    if (pricing.mode !== "live" || !ticker) {
      continue;
    }

    if (!usTickerRows.has(ticker)) {
      usTickerRows.set(ticker, []);
    }
    usTickerRows.get(ticker)!.push({ rawTicker: row.ticker });
  }
  const uniqueUsTickers = Array.from(usTickerRows.keys());

  if (uniqueAsxLikeTickers.length === 0 && uniqueCryptoTickers.length === 0 && bullionRows.length === 0 && uniqueUsTickers.length === 0) {
    setScopedMetaValue(db, userId, LAST_PRICE_REFRESH_KEY, nowIso);
    return {
      state: readPortfolioState(userId),
      updatedTickers: [],
      failedTickers: [],
      fetchedAt: nowIso,
    };
  }

  const quoteUpdates: Array<{ source: string; ticker: string; price: number; prevClose: number; openPrice: number }> = [];
  const bullionUpdates: Array<{ id: string; price: number; prevClose: number; openPrice: number; metal: "gold" | "silver" }> = [];
  const updatedLabels = new Set<string>();
  const failedTickers: string[] = [];

  // Fetch every holding's quote in parallel (one retry each). Doing these one
  // after another meant a multi-holding refresh ran long enough to be dropped by
  // the platform's request timeout, which the browser reports as "Failed to
  // fetch". Concurrency is bounded by the handful of distinct tickers held.
  const asxQuoteEntries = await Promise.all(
    uniqueAsxLikeTickers.map(async (ticker) => {
      let quote = await fetchAsxQuoteFromYahoo(ticker);
      if (!quote) quote = await fetchAsxQuoteFromYahoo(ticker);
      return [ticker, quote] as const;
    }),
  );
  for (const [ticker, quote] of asxQuoteEntries) {
    const price = sanitizeNumber(quote?.price, Number.NaN);
    const prevClose = sanitizeNumber(quote?.prevClose, price);
    const openPrice = sanitizeNumber(quote?.openPrice, Number.NaN);

    if (Number.isFinite(price) && price > 0) {
      const safePrevClose = Number.isFinite(prevClose) && prevClose > 0 ? prevClose : price;
      // Push an update for each source that holds this ticker
      const rowsForTicker = asxLikeTickerRows.get(ticker) ?? [{ source: "asx" as DataSource, rawTicker: ticker }];
      for (const row of rowsForTicker) {
        quoteUpdates.push({
          source: row.source,
          ticker: row.rawTicker,
          price,
          prevClose: safePrevClose,
          openPrice: Number.isFinite(openPrice) && openPrice > 0 ? openPrice : safePrevClose,
        });
      }
      const distinctSources = Array.from(new Set(rowsForTicker.map((row) => row.source)));
      const sourceLabel = distinctSources.length > 1 ? `${ticker} (${distinctSources.join(",")})` : ticker;
      updatedLabels.add(sourceLabel);
    } else {
      failedTickers.push(ticker);
    }
  }

  const cryptoQuoteEntries = await Promise.all(
    uniqueCryptoTickers.map(async (ticker) => {
      let quote = await fetchCryptoQuoteFromYahoo(ticker);
      if (!quote) quote = await fetchCryptoQuoteFromYahoo(ticker);
      return [ticker, quote] as const;
    }),
  );
  for (const [ticker, quote] of cryptoQuoteEntries) {
    const price = sanitizeNumber(quote?.price, Number.NaN);
    const prevClose = sanitizeNumber(quote?.prevClose, price);
    const openPrice = sanitizeNumber(quote?.openPrice, Number.NaN);

    if (Number.isFinite(price) && price > 0) {
      const safePrevClose = Number.isFinite(prevClose) && prevClose > 0 ? prevClose : price;
      quoteUpdates.push({
        source: "crypto",
        ticker,
        price,
        prevClose: safePrevClose,
        openPrice: Number.isFinite(openPrice) && openPrice > 0 ? openPrice : safePrevClose,
      });
      updatedLabels.add(`${ticker} (crypto)`);
    } else {
      failedTickers.push(`${ticker} (crypto)`);
    }
  }

  if (bullionRows.length > 0) {
    const [goldQuote, silverQuote] = await Promise.all([
      fetchBullionSpotFromYahoo("gold"),
      fetchBullionSpotFromYahoo("silver"),
    ]);

    for (const row of bullionRows) {
      const metal = detectBullionMetal(row);
      const quote = metal === "gold" ? goldQuote : silverQuote;
      const price = sanitizeNumber(quote?.price, Number.NaN);
      const prevClose = sanitizeNumber(quote?.prevClose, price);
      const openPrice = sanitizeNumber(quote?.openPrice, Number.NaN);

      if (Number.isFinite(price) && price > 0) {
        const safePrevClose = Number.isFinite(prevClose) && prevClose > 0 ? prevClose : price;
        bullionUpdates.push({
          id: row.id,
          price,
          prevClose: safePrevClose,
          openPrice: Number.isFinite(openPrice) && openPrice > 0 ? openPrice : safePrevClose,
          metal,
        });
        updatedLabels.add(metal === "gold" ? "XAU (gold)" : "XAG (silver)");
      } else {
        failedTickers.push(metal === "gold" ? "XAU (gold)" : "XAG (silver)");
      }
    }
  }

  if (uniqueUsTickers.length > 0) {
    // Fetch AUD/USD once and reuse for all US stock conversions
    const audUsdQuote = await fetchYahooQuoteBySymbol("AUDUSD=X");
    const audUsdRate = sanitizeNumber(audUsdQuote?.price, Number.NaN);
    const audUsdPrevRate = sanitizeNumber(audUsdQuote?.prevClose, audUsdRate);
    const audUsdOpenRate = sanitizeNumber(audUsdQuote?.openPrice, audUsdPrevRate);

    if (!Number.isFinite(audUsdRate) || audUsdRate <= 0) {
      for (const ticker of uniqueUsTickers) {
        failedTickers.push(`${ticker} (us)`);
      }
    } else {
      const usQuoteEntries = await Promise.all(
        uniqueUsTickers.map(async (ticker) => {
          let quote = await fetchUsQuoteFromYahoo(ticker);
          if (!quote) quote = await fetchUsQuoteFromYahoo(ticker);
          return [ticker, quote] as const;
        }),
      );
      for (const [ticker, quote] of usQuoteEntries) {
        const usdPrice = sanitizeNumber(quote?.price, Number.NaN);
        const usdPrevClose = sanitizeNumber(quote?.prevClose, usdPrice);
        const usdOpenPrice = sanitizeNumber(quote?.openPrice, Number.NaN);

        if (Number.isFinite(usdPrice) && usdPrice > 0) {
          const audPrice = usdPrice / audUsdRate;
          const prevRate = Number.isFinite(audUsdPrevRate) && audUsdPrevRate > 0 ? audUsdPrevRate : audUsdRate;
          const audPrevClose = Number.isFinite(usdPrevClose) && usdPrevClose > 0 ? usdPrevClose / prevRate : audPrice;
          const openRate = Number.isFinite(audUsdOpenRate) && audUsdOpenRate > 0 ? audUsdOpenRate : prevRate;
          const audOpenPrice = Number.isFinite(usdOpenPrice) && usdOpenPrice > 0 ? usdOpenPrice / openRate : audPrevClose;

          const rowsForTicker = usTickerRows.get(ticker) ?? [{ rawTicker: ticker }];
          for (const row of rowsForTicker) {
            quoteUpdates.push({
              source: "us",
              ticker: row.rawTicker,
              price: audPrice,
              prevClose: audPrevClose,
              openPrice: audOpenPrice,
            });
          }
          updatedLabels.add(`${ticker} (us)`);
        } else {
          failedTickers.push(`${ticker} (us)`);
        }
      }
    }
  }

  if (quoteUpdates.length === 0 && bullionUpdates.length === 0) {
    db.exec("BEGIN IMMEDIATE");

    try {
      resetSessionMoversForUserDate(db, userId, sessionDate);
      setScopedMetaValue(db, userId, LAST_PRICE_REFRESH_KEY, nowIso);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      state: readPortfolioState(userId),
      updatedTickers: [],
      failedTickers,
      fetchedAt: nowIso,
    };
  }

  db.exec("BEGIN IMMEDIATE");

  try {
    resetSessionMoversForUserDate(db, userId, sessionDate);

    const updateStmt = db.prepare(`
      UPDATE holdings
      SET
        prev_close = ?,
        price = ?,
        value = CASE WHEN units > 0 THEN units * ? ELSE value END,
        session_open = CASE WHEN session_open = 0 THEN ? ELSE session_open END
      WHERE source = ? AND ticker = ? AND id LIKE ?
    `);

    const bullionUpdateStmt = db.prepare(`
      UPDATE holdings
      SET
        prev_close = ?,
        price = ?,
        value = CASE WHEN units > 0 THEN units * ? ELSE value END,
        session_open = CASE WHEN session_open = 0 THEN ? ELSE session_open END
      WHERE id = ? AND source = 'gold'
    `);

    // US holdings are converted USD->AUD on refresh. A session_open captured in
    // USD (at import, before conversion) would read as a ~+51% "move" — the
    // exchange rate, not a real gain. Force it to the converted market open so
    // Session Movers compares like with like, repairing any stale USD value.
    const usUpdateStmt = db.prepare(`
      UPDATE holdings
      SET
        prev_close = ?,
        price = ?,
        value = CASE WHEN units > 0 THEN units * ? ELSE value END,
        session_open = CASE WHEN ? > 0 THEN ? ELSE session_open END
      WHERE source = 'us' AND ticker = ? AND id LIKE ?
    `);

    for (const quote of quoteUpdates) {
      if (quote.source === "us") {
        usUpdateStmt.run(quote.prevClose, quote.price, quote.price, quote.openPrice, quote.openPrice, quote.ticker, scopedPattern);
      } else {
        updateStmt.run(quote.prevClose, quote.price, quote.price, quote.openPrice, quote.source, quote.ticker, scopedPattern);
      }
    }

    for (const quote of bullionUpdates) {
      bullionUpdateStmt.run(quote.prevClose, quote.price, quote.price, quote.openPrice, quote.id);
    }

    const totalRow = db
      .prepare("SELECT COALESCE(SUM(value), 0) AS total_value FROM holdings WHERE id LIKE ?")
      .get(scopedPattern) as { total_value: number };

    db.prepare(`
      INSERT INTO snapshots (date, value)
      VALUES (?, ?)
      ON CONFLICT(date) DO UPDATE SET value = excluded.value
    `).run(scopeId(userId, nowIso), sanitizeNumber(totalRow.total_value));

    setScopedMetaValue(db, userId, UPDATED_AT_KEY, nowIso);
    setScopedMetaValue(db, userId, LAST_PRICE_REFRESH_KEY, nowIso);

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return {
    state: readPortfolioState(userId),
    updatedTickers: Array.from(updatedLabels),
    failedTickers,
    fetchedAt: nowIso,
  };
}

/**
 * Reset session movers by setting prev_close = price for all holdings.
 * Intended to run daily at midnight Sydney time so the "Session Movers"
 * panel starts each trading day from 0% change.
 */
export function resetSessionMovers(userId: string): { resetCount: number } {
  const db = getDb();
  const sessionDate = toSydneyDateKey(new Date());

  return { resetCount: resetSessionMoversForUserDate(db, userId, sessionDate) };
}

/**
 * Reset session movers for ALL users. Used by the scheduled midnight task.
 */
export function resetAllSessionMovers(): { resetCount: number } {
  const db = getDb();
  const sessionDate = toSydneyDateKey(new Date());

  const result = db.prepare(`
    UPDATE holdings
    SET
      session_open = price,
      session_date = ?
    WHERE price > 0 AND COALESCE(session_date, '') <> ?
  `).run(sessionDate, sessionDate) as { changes?: number };

  return { resetCount: Number(result.changes || 0) };
}

// ── The look-through risk basis ─────────────────────────────────────────────

/**
 * The two things every risk figure below is computed from.
 *
 * Volatility, drawdown, VaR, CVaR, Cornish-Fisher VaR, beta, tracking error,
 * Sharpe, Sortino, skew, the correlation matrix, the regime read and the
 * per-holding contributions all derive from a set of weights and a set of
 * aligned daily return series. Nothing else. So swapping what those two
 * contain — wrappers, or the securities inside them — moves every one of them
 * without touching a line of the arithmetic.
 */
interface RiskBasis {
  valueByTicker: Map<string, { ticker: string; source: DataSource; value: number; label: string }>;
  returnsByTicker: Map<string, Map<string, number>>;
  failedTickers: string[];
  nonLiveLabels: Set<string>;
  outlierReturnsRemoved: number;
  notes: string[];
}

/**
 * How many securities get their own price series.
 *
 * Every directly-held line is priced regardless — those are what the account
 * actually contains, and dropping one would change the portfolio. The cap
 * applies to fund constituents, largest first, because a fund's long tail is
 * already represented: whatever is not priced individually stays inside the
 * fund's own series, which is exactly where it was.
 */
const LOOKTHROUGH_PRICED_CAP = 30;

/**
 * A fund is only split apart when enough of it is left over to carry the rest.
 *
 * The tail series is derived by subtracting the priced constituents from the
 * fund's own return and dividing by what remains. As that remainder shrinks the
 * division amplifies everything the subtraction could not account for — fees,
 * tracking error, a quarter-old weight, the premium to NAV — until the tail is
 * noise with a large weight. Below the floor the fund's value is attributed
 * entirely to its priced constituents instead.
 */
const TAIL_FLOOR = 0.1;

/** Yahoo tolerates this many at once; the retry path handles the rest. */
const SERIES_CONCURRENCY = 6;

/** Returns by date for one symbol, in AUD, cleaned the same way as everywhere. */
async function returnsForSymbol(
  symbol: string,
  market: "us" | "asx" | "crypto",
  range: string,
  audUsdByDate: ReadonlyMap<string, number>,
): Promise<{ returns: Map<string, number>; outliers: number } | null> {
  const raw = market === "crypto"
    ? await fetchCryptoSeriesFromYahoo(symbol, range)
    : market === "us"
      ? await fetchUsSeriesFromYahoo(symbol, range)
      : await fetchAsxSeriesFromYahoo(symbol, range);
  if (!raw || raw.length < 2) return null;

  const series = (market === "us" || market === "crypto") && audUsdByDate.size > 0
    ? convertSeriesToAud(raw, audUsdByDate)
    : raw;
  if (series.length < 2) return null;

  const rawReturns = calculateReturnsFromPrices(series);
  const cleaned = cleanReturnsForRisk(rawReturns);
  if (cleaned.length < 1) return null;

  return {
    returns: new Map(
      cleaned
        .filter((p) => p.date.length > 0 && Number.isFinite(p.value))
        .map((p) => [p.date, p.value]),
    ),
    outliers: Math.max(0, rawReturns.length - cleaned.length),
  };
}

/** Run an async mapper over a list with a bounded number in flight. */
async function mapBounded<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const i = next;
      next += 1;
      if (i >= items.length) return;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

/**
 * What a fund does that its priced constituents do not explain.
 *
 * A fund's return is the weighted average of everything it holds, so once some
 * of those holdings have their own price series the rest follows by
 * subtraction:
 *
 *     r_tail = (r_fund - SUM w_i * r_i) / tailShare
 *
 * where w_i are the constituents' weights in the fund and tailShare is what is
 * left. This is what keeps the reconstruction exact: blend the priced
 * constituents back with this series at these weights and the fund's own return
 * comes out, so the portfolio's volatility and VaR are unchanged by the
 * decomposition and only the attribution moves.
 *
 * What it is not is a traded series. It absorbs everything the subtraction
 * cannot account for — the fund's fee, its tracking error, its premium to NAV,
 * a weight that is a quarter old — and then divides all of it by tailShare. So
 * the line reads more volatile than the securities in it really are, by roughly
 * 1/tailShare, which is why the fund is kept whole when tailShare is small.
 *
 * A date any constituent is missing cannot be decomposed and is left out,
 * rather than charging the gap to the tail.
 */
export function deriveTailReturns(
  fundReturns: ReadonlyMap<string, number>,
  constituents: readonly { weight: number; returns: ReadonlyMap<string, number> }[],
  tailShare: number,
): Map<string, number> {
  const out = new Map<string, number>();
  if (!(tailShare > 0)) return out;

  for (const [date, fundReturn] of fundReturns) {
    if (!Number.isFinite(fundReturn)) continue;
    let explained = 0;
    let complete = true;
    for (const c of constituents) {
      const r = c.returns.get(date);
      if (r == null || !Number.isFinite(r)) { complete = false; break; }
      explained += c.weight * r;
    }
    if (!complete) continue;
    const tail = (fundReturn - explained) / tailShare;
    if (Number.isFinite(tail)) out.set(date, tail);
  }
  return out;
}

/**
 * The risk basis measured on the securities inside the funds.
 *
 * The arithmetic that makes this honest is one line. A fund's return is the
 * weighted average of what it holds, so once the priced constituents are known
 * the rest of the fund follows by subtraction:
 *
 *     r_tail = (r_fund - SUM over priced i of w_i * r_i) / (1 - SUM w_i)
 *
 * That matters because it keeps the reconstruction exact. The portfolio built
 * from priced securities plus derived tails has, by construction, the same
 * return series as the portfolio built from the wrappers — so the headline
 * volatility and VaR should barely move, and anything that moves a lot is a
 * fault rather than a discovery. What changes is the attribution: the
 * correlation matrix and the risk contributions name companies, and a security
 * held both directly and inside a fund appears once, at its real weight.
 *
 * Returns null when nothing could be resolved, and the caller falls back to the
 * wrapper basis rather than showing nothing.
 */
async function buildLookThroughRiskBasis(
  userId: string,
  range: string,
): Promise<RiskBasis | null> {
  const holdings = readPortfolioState(userId).holdings.filter((h) => Number(h.value) > 0);
  if (holdings.length === 0) return null;

  const { lookThroughCached } = await import("@/lib/lookthrough-service");
  const { normaliseTicker } = await import("@/lib/lookthrough");
  const { resolveSymbols, securityIdKey } = await import("@/lib/security-symbol");

  const book = await lookThroughCached(
    holdings.map((h) => ({ ticker: h.ticker, name: h.name, value: h.value, source: h.source })),
    userId,
  );
  if (!book.hasLookThrough || book.positions.length === 0) return null;

  // How each imported line is priced today. The authority on a directly-held
  // security's symbol and market is the line the user imported, not a filing.
  const byHoldingTicker = new Map<string, { symbol: string; market: "us" | "asx" | "crypto"; label: string }>();
  const nonLiveLabels = new Set<string>();
  for (const h of holdings) {
    const source = normalizeSource(h.source);
    if (source === "tax" || source === "savings") continue;
    const pricing = getHoldingPricingDescriptor(h);
    const symbol = sanitizeString(pricing.refreshableTicker || h.ticker, "").toUpperCase();
    if (!symbol || !(Number(h.value) > 0)) continue;

    if (pricing.mode !== "live") {
      const rawTicker = sanitizeString(h.ticker, "").toUpperCase();
      const name = sanitizeString(h.name, "");
      nonLiveLabels.add(
        isSyntheticTicker(rawTicker) && name ? name : (rawTicker || name || String(source)).toUpperCase(),
      );
      continue;
    }
    byHoldingTicker.set(normaliseTicker(h.ticker), {
      symbol,
      market: source === "crypto" ? "crypto" : source === "us" ? "us" : "asx",
      label: source === "crypto" ? `${symbol} (crypto)` : symbol,
    });
  }

  const valueOfHolding = new Map<string, number>();
  for (const h of holdings) {
    const t = normaliseTicker(h.ticker);
    valueOfHolding.set(t, (valueOfHolding.get(t) ?? 0) + (Number(h.value) || 0));
  }

  /*
   * Which positions to price.
   *
   * A directly-held line first and unconditionally: it is in the account, it is
   * priced today, and leaving it out would be a regression. Then the largest
   * fund constituents up to the cap. A position that is both — Apple held
   * outright and inside an S&P 500 tracker — is one position and is priced once.
   */
  const ranked = [...book.positions]
    .filter((p) => Number.isFinite(p.value) && p.value > 0)
    .sort((a, b) => b.value - a.value);

  const directFirst = ranked.filter((p) => p.directFrom.some((t) => byHoldingTicker.has(normaliseTicker(t))));
  const rest = ranked.filter((p) => !directFirst.includes(p));
  const candidates = [
    ...directFirst,
    ...rest.slice(0, Math.max(0, LOOKTHROUGH_PRICED_CAP - directFirst.length)),
  ];

  // Identifiers for the ones with no imported line behind them: a filing names
  // them by ISIN and CUSIP and never by ticker.
  const needMapping = candidates.filter(
    (p) => !p.directFrom.some((t) => byHoldingTicker.has(normaliseTicker(t))),
  );
  const mapped = await resolveSymbols(
    needMapping.map((p) => ({ isin: p.isin, cusip: p.cusip })),
    { maxRequests: 6 },
  ).catch(() => new Map());

  interface Priced { key: string; label: string; symbol: string; market: "us" | "asx" | "crypto" }
  const priced = new Map<string, Priced>();
  for (const p of candidates) {
    const own = p.directFrom
      .map((t) => byHoldingTicker.get(normaliseTicker(t)))
      .find((x) => x !== undefined);
    if (own) {
      priced.set(p.key, { key: p.key, label: p.name || own.label, symbol: own.symbol, market: own.market });
      continue;
    }
    const idKey = securityIdKey({ isin: p.isin, cusip: p.cusip });
    const hit = idKey ? mapped.get(idKey) : undefined;
    if (hit) priced.set(p.key, { key: p.key, label: p.name || hit.symbol, symbol: hit.symbol, market: hit.market });
  }

  if (priced.size === 0) return null;

  // Every fund the book resolved needs its own series too, both to derive its
  // tail and to fall back on if the decomposition cannot be trusted.
  const fundTickers = [...new Set(book.sources.map((s) => normaliseTicker(s.fundTicker)))]
    .filter((t) => byHoldingTicker.has(t));

  const needsFx = [...priced.values()].some((p) => p.market !== "asx")
    || fundTickers.some((t) => byHoldingTicker.get(t)?.market !== "asx");
  const audUsdByDate = needsFx ? await fetchAudUsdByDate(range) : new Map<string, number>();

  const notes: string[] = [];
  if (needsFx && audUsdByDate.size === 0) {
    notes.push("AUD/USD history was unavailable, so US returns are measured in USD while their "
      + "weights are in AUD — currency movement is missing from these figures.");
  }

  let outlierReturnsRemoved = 0;
  const failedTickers: string[] = [];

  const securitySeries = new Map<string, Map<string, number>>();
  const fetched = await mapBounded([...priced.values()], SERIES_CONCURRENCY, async (p) =>
    ({ p, got: await returnsForSymbol(p.symbol, p.market, range, audUsdByDate).catch(() => null) }));
  for (const { p, got } of fetched) {
    if (!got) { failedTickers.push(p.label); continue; }
    securitySeries.set(p.key, got.returns);
    outlierReturnsRemoved += got.outliers;
  }

  const fundSeries = new Map<string, Map<string, number>>();
  const fundFetched = await mapBounded(fundTickers, SERIES_CONCURRENCY, async (t) => {
    const own = byHoldingTicker.get(t)!;
    return { t, got: await returnsForSymbol(own.symbol, own.market, range, audUsdByDate).catch(() => null) };
  });
  for (const { t, got } of fundFetched) {
    if (!got) continue;
    fundSeries.set(t, got.returns);
    outlierReturnsRemoved += got.outliers;
  }

  // ── Assemble ──────────────────────────────────────────────────────────────
  const valueByTicker: RiskBasis["valueByTicker"] = new Map();
  const returnsByTicker: RiskBasis["returnsByTicker"] = new Map();

  const addValue = (key: string, label: string, ticker: string, source: DataSource, value: number) => {
    const existing = valueByTicker.get(key);
    valueByTicker.set(key, {
      ticker, source, label,
      value: (existing?.value ?? 0) + value,
    });
  };
  const marketToSource = (m: "us" | "asx" | "crypto"): DataSource =>
    m === "crypto" ? "crypto" : m === "us" ? "us" : "asx";

  /*
   * The effective position a directly-held line fed.
   *
   * `directFrom` is recorded during the fold, where the issuer-name match has
   * already decided that the user's AAPL and a filing's US0378331005 are one
   * company. Reading it back is how the direct parcel lands on the same key as
   * the fund's slice of the same company.
   */
  const positionFor = (holdingTicker: string) =>
    book.positions.find((p) => p.directFrom.some((t) => normaliseTicker(t) === holdingTicker));

  let decomposed = 0;
  let keptWhole = 0;

  for (const holding of holdings) {
    const ticker = normaliseTicker(holding.ticker);
    const own = byHoldingTicker.get(ticker);
    const value = Number(holding.value) || 0;
    if (!own || value <= 0) continue;

    const isResolvedFund = fundSeries.has(ticker);
    if (!isResolvedFund) {
      /*
       * Not a fund, or a fund whose own series could not be read. Either way it
       * stands as itself — but under the effective book's key for it, not under
       * its own ticker.
       *
       * That distinction is the whole point. A portfolio holding NVIDIA
       * outright and an S&P 500 tracker has one NVIDIA exposure, and keying the
       * direct parcel separately split it in two: the risk table showed "NVDA
       * 12.4%" beside "NVIDIA Corp. 5.0%" and the correlation matrix carried
       * both, which is the understatement this engine exists to remove,
       * reintroduced one layer down.
       */
      const position = positionFor(ticker);
      const pricedHere = position ? priced.get(position.key) : undefined;
      if (position && pricedHere && securitySeries.has(position.key)) {
        addValue(position.key, position.name || own.label, pricedHere.symbol,
          marketToSource(pricedHere.market), value);
        returnsByTicker.set(position.key, securitySeries.get(position.key)!);
        continue;
      }

      // Past the priced cap, or unpriceable from the book: price it on its own,
      // since a line the account actually holds must never drop out.
      const got = await returnsForSymbol(own.symbol, own.market, range, audUsdByDate).catch(() => null);
      const key = position?.key ?? `${marketToSource(own.market)}:${own.symbol}`;
      // Count its value toward the portfolio weight whether or not a return
      // series could be fetched. Dropping an unpriceable line from the value map
      // removed it from the weight denominator, so every other holding's weight
      // was inflated (the shown rows summed to 100% without it).
      addValue(key, position?.name || own.label, own.symbol, marketToSource(own.market), value);
      if (!got) { failedTickers.push(own.label); continue; }
      outlierReturnsRemoved += got.outliers;
      returnsByTicker.set(key, got.returns);
      continue;
    }

    // What this fund routed to securities we can price.
    const contributions: Array<{ key: string; value: number }> = [];
    for (const p of book.positions) {
      const slice = p.via.find((v) => normaliseTicker(v.fundTicker) === ticker);
      if (!slice || !(slice.value > 0)) continue;
      if (!securitySeries.has(p.key)) continue;
      contributions.push({ key: p.key, value: slice.value });
    }

    const pricedShare = contributions.reduce((sum, c) => sum + c.value, 0) / value;
    if (!(pricedShare > 0)) {
      const key = `${marketToSource(own.market)}:${own.symbol}`;
      addValue(key, own.label, own.symbol, marketToSource(own.market), value);
      returnsByTicker.set(key, fundSeries.get(ticker)!);
      keptWhole += 1;
      continue;
    }

    const tailShare = 1 - Math.min(1, pricedShare);
    const rescale = tailShare <= TAIL_FLOOR;

    for (const c of contributions) {
      const p = priced.get(c.key)!;
      addValue(c.key, p.label, p.symbol, marketToSource(p.market), rescale ? c.value / pricedShare : c.value);
      returnsByTicker.set(c.key, securitySeries.get(c.key)!);
    }

    if (!rescale) {
      /*
       * The rest of the fund, as its own line, with the series the subtraction
       * leaves. Named for what it is: everything in the fund that is not shown
       * separately, which includes the long tail and anything the filing did
       * not cover.
       */
      const fundReturns = fundSeries.get(ticker)!;
      const tail = deriveTailReturns(
        fundReturns,
        contributions.map((c) => ({ weight: c.value / value, returns: securitySeries.get(c.key)! })),
        tailShare,
      );

      if (tail.size >= 2) {
        const key = `tail:${ticker}`;
        addValue(key, `${ticker} — rest of the fund`, ticker, marketToSource(own.market), value * tailShare);
        returnsByTicker.set(key, tail);
      } else {
        // Could not decompose: keep the fund whole rather than lose its value.
        for (const c of contributions) {
          valueByTicker.delete(c.key);
          returnsByTicker.delete(c.key);
        }
        const key = `${marketToSource(own.market)}:${own.symbol}`;
        addValue(key, own.label, own.symbol, marketToSource(own.market), value);
        returnsByTicker.set(key, fundReturns);
        keptWhole += 1;
        continue;
      }
    }
    decomposed += 1;
  }

  // Anything with a weight but no series would silently drop out of the blend.
  for (const key of [...valueByTicker.keys()]) {
    if (!returnsByTicker.has(key)) valueByTicker.delete(key);
  }

  if (returnsByTicker.size === 0) return null;

  notes.push(
    `Measured on ${returnsByTicker.size} securities rather than ${holdings.length} holdings: `
    + `${decomposed} fund${decomposed === 1 ? "" : "s"} broken into constituents`
    + (keptWhole > 0 ? `, ${keptWhole} kept whole` : "")
    + ". Whatever is not priced separately stays in one line per fund, derived from the fund's "
    + "own price history, so the portfolio totals match the holdings view exactly while the "
    + "attribution names companies. That line is a remainder rather than a traded security: it "
    + "carries the fund's fee and tracking error as well as its untouched holdings, so its own "
    + "volatility reads higher than the shares inside it.",
  );
  if (needsFx && audUsdByDate.size > 0) {
    notes.push("US returns are converted to AUD through AUD/USD.");
  }

  return {
    valueByTicker, returnsByTicker, failedTickers, nonLiveLabels, outlierReturnsRemoved, notes,
  };
}

export interface HistoricalRiskOptions {
  /**
   * "lookthrough" measures the securities inside each fund, falling back to
   * "holdings" when nothing could be resolved — a portfolio of shares has no
   * look-through to do and must still get its numbers.
   */
  basis?: "holdings" | "lookthrough";
}

export async function estimateHistoricalRiskFromYahoo(
  userId: string,
  riskWindow: RiskWindow = "3M",
  options: HistoricalRiskOptions = {},
): Promise<HistoricalRiskEstimateResult> {
  const db = getDb();
  const scopedPattern = userLikePattern(userId);
  const windowSettings = RISK_WINDOW_SETTINGS[riskWindow];
  const benchmarkSymbol = "^AXJO";
  const benchmarkName = "ASX 200";
  // Set to "lookthrough" only once a look-through basis has actually been
  // built, so the figures never claim a basis they were not computed on.
  let usedBasis: "holdings" | "lookthrough" = "holdings";

  const rows = db
    .prepare(`
      SELECT source, ticker, name, sector, value
      FROM holdings
      WHERE value > 0 AND id LIKE ?
    `)
    .all(scopedPattern) as (HoldingRiskRow & { name?: string; sector?: string })[];

  const totalPortfolioValue = rows.reduce((acc, row) => acc + sanitizeNumber(row.value, 0), 0);

  if (rows.length === 0 || totalPortfolioValue <= 0) {
    return {
      source: "yahoo_estimate",
      lessAccurateThanSnapshots: true,
      basis: usedBasis,
      note: "Estimated from Yahoo historical market performance. This is less accurate than your own portfolio snapshot history. No holdings available yet.",
      benchmarkSymbol,
      benchmarkName,
      riskWindow,
      pointsTarget: windowSettings.maxPoints,
      pointsUsed: 0,
      returnsCount: 0,
      benchmarkPointsUsed: 0,
      usedTickers: [],
      failedTickers: [],
      notPriced: [],
      volatilityAnnualPct: null,
      maxDrawdownPct: null,
      var95Pct: null,
      var95Amount: null,
      cvar95Pct: null,
      cvar95Amount: null,
      betaToBenchmark: null,
      trackingErrorAnnualPct: null,
      correlationToBenchmark: null,
      outlierReturnsRemoved: 0,
      cornishFisherVar95Pct: null,
      cornishFisherVar95Amount: null,
      rsi14: null,
      stochastic14: null,
      obvValue: null,
      obvTrend: null,
      correlationMatrix: null,
      regime: null,
      factorExposure: null,
      sharpeRatioAnnual: null,
      sortinoRatioAnnual: null,
      returnSkewness: null,
      holdingRisk: [],
    };
  }

  let valueByTicker = new Map<string, { ticker: string; source: DataSource; value: number; label: string }>();
  const nonLiveLabels = new Set<string>();
  for (const row of rows) {
    const source = normalizeSource(row.source);
    if (source === "tax" || source === "savings") {
      continue;
    }

    const pricing = getHoldingPricingDescriptor(row);
    const ticker = sanitizeString(pricing.refreshableTicker || row.ticker, "").toUpperCase();
    const value = sanitizeNumber(row.value, 0);
    if (!ticker || value <= 0) {
      continue;
    }

    if (pricing.mode !== "live") {
      // A placeholder the importer invented (FUND-1, GOLD-2) is not a symbol;
      // naming the holding is both true and more useful to a reader.
      const rawTicker = sanitizeString(row.ticker, "").toUpperCase();
      const holdingName = sanitizeString(row.name, "");
      nonLiveLabels.add(
        isSyntheticTicker(rawTicker) && holdingName
          ? holdingName
          : (rawTicker || holdingName || String(source)).toUpperCase(),
      );
      continue;
    }

    const key = `${source}:${ticker}`;
    const existing = valueByTicker.get(key);
    valueByTicker.set(key, {
      ticker,
      source,
      value: (existing?.value || 0) + value,
      label: source === "crypto" ? `${ticker} (crypto)` : ticker,
    });
  }

  let returnsByTicker = new Map<string, Map<string, number>>();
  let failedTickers: string[] = [];
  let outlierReturnsRemoved = 0;
  const basisNotes: string[] = [];

  /*
   * The securities inside the funds, where they can be had.
   *
   * Attempted before the wrapper series are fetched, because when it succeeds
   * those fetches are not needed — the basis builder reads each fund's own
   * series itself, to derive the part of the fund it does not price
   * individually. Falls through to the wrapper basis when nothing resolves,
   * which is the normal case for a portfolio of ordinary shares.
   */
  const lookThroughBasis = options.basis === "lookthrough"
    ? await buildLookThroughRiskBasis(userId, windowSettings.yahooRange).catch(() => null)
    : null;

  if (lookThroughBasis) {
    valueByTicker = lookThroughBasis.valueByTicker;
    returnsByTicker = lookThroughBasis.returnsByTicker;
    failedTickers = lookThroughBasis.failedTickers;
    for (const label of lookThroughBasis.nonLiveLabels) nonLiveLabels.add(label);
    outlierReturnsRemoved = lookThroughBasis.outlierReturnsRemoved;
    basisNotes.push(...lookThroughBasis.notes);
    usedBasis = "lookthrough";
  }

  /*
   * US and crypto series are quoted in USD; everything else here is in AUD, and
   * so are the weights. Fetched once and only when something needs it.
   */
  const needsFx = !lookThroughBasis
    && [...valueByTicker.values()].some((h) => h.source === "us" || h.source === "crypto");
  const audUsdByDate = needsFx
    ? await fetchAudUsdByDate(windowSettings.yahooRange)
    : new Map<string, number>();
  let currencyNote: string | null = null;
  if (needsFx && audUsdByDate.size === 0) {
    // Rather than silently blend two currencies, say that is what happened.
    currencyNote = "AUD/USD history was unavailable, so US holdings' returns are measured in USD "
      + "while their weights are in AUD — currency movement is missing from these figures.";
  }

  for (const [key, holding] of (lookThroughBasis ? [] : valueByTicker.entries())) {
    const raw = holding.source === "crypto"
      ? await fetchCryptoSeriesFromYahoo(holding.ticker, windowSettings.yahooRange)
      : holding.source === "us"
        ? await fetchUsSeriesFromYahoo(holding.ticker, windowSettings.yahooRange)
        : await fetchAsxSeriesFromYahoo(holding.ticker, windowSettings.yahooRange);

    const quotedInUsd = holding.source === "us" || holding.source === "crypto";
    const series = raw && quotedInUsd && audUsdByDate.size > 0
      ? convertSeriesToAud(raw, audUsdByDate)
      : raw;

    if (!series || series.length < 2) {
      failedTickers.push(holding.label);
      continue;
    }

    const rawReturns = calculateReturnsFromPrices(series);
    const returns = cleanReturnsForRisk(rawReturns);
    outlierReturnsRemoved += Math.max(0, rawReturns.length - returns.length);
    if (returns.length >= 1) {
      returnsByTicker.set(
        key,
        new Map(
          returns
            .filter((point) => point.date.length > 0 && Number.isFinite(point.value))
            .map((point) => [point.date, point.value]),
        ),
      );
    } else {
      failedTickers.push(holding.label);
    }
  }

  if (returnsByTicker.size === 0) {
    return {
      source: "yahoo_estimate",
      lessAccurateThanSnapshots: true,
      basis: usedBasis,
      note: "Estimated from Yahoo historical market performance. This is less accurate than your own portfolio snapshot history. Could not fetch enough history for current tickers.",
      benchmarkSymbol,
      benchmarkName,
      riskWindow,
      pointsTarget: windowSettings.maxPoints,
      pointsUsed: 0,
      returnsCount: 0,
      benchmarkPointsUsed: 0,
      usedTickers: [],
      failedTickers,
      notPriced: Array.from(nonLiveLabels),
      volatilityAnnualPct: null,
      maxDrawdownPct: null,
      var95Pct: null,
      var95Amount: null,
      cvar95Pct: null,
      cvar95Amount: null,
      betaToBenchmark: null,
      trackingErrorAnnualPct: null,
      correlationToBenchmark: null,
      outlierReturnsRemoved,
      cornishFisherVar95Pct: null,
      cornishFisherVar95Amount: null,
      rsi14: null,
      stochastic14: null,
      obvValue: null,
      obvTrend: null,
      correlationMatrix: null,
      regime: null,
      factorExposure: null,
      sharpeRatioAnnual: null,
      sortinoRatioAnnual: null,
      returnSkewness: null,
      holdingRisk: [],
    };
  }

  const usedKeys = Array.from(returnsByTicker.keys());
  const usedTickers = usedKeys.map((key) => valueByTicker.get(key)?.label || key);
  const usedValueTotal = usedKeys.reduce((acc, key) => acc + (valueByTicker.get(key)?.value || 0), 0);

  const commonDates = intersectReturnDates(returnsByTicker);
  const selectedDates = commonDates.slice(-windowSettings.maxPoints);
  const pointsUsed = selectedDates.length;

  if (!Number.isFinite(pointsUsed) || pointsUsed < 2) {
    return {
      source: "yahoo_estimate",
      lessAccurateThanSnapshots: true,
      basis: usedBasis,
      note: "Estimated from Yahoo historical market performance. This is less accurate than your own portfolio snapshot history. Not enough date-aligned return points available.",
      benchmarkSymbol,
      benchmarkName,
      riskWindow,
      pointsTarget: windowSettings.maxPoints,
      pointsUsed: 0,
      returnsCount: 0,
      benchmarkPointsUsed: 0,
      usedTickers,
      failedTickers,
      notPriced: Array.from(nonLiveLabels),
      volatilityAnnualPct: null,
      maxDrawdownPct: null,
      var95Pct: null,
      var95Amount: null,
      cvar95Pct: null,
      cvar95Amount: null,
      betaToBenchmark: null,
      trackingErrorAnnualPct: null,
      correlationToBenchmark: null,
      outlierReturnsRemoved,
      cornishFisherVar95Pct: null,
      cornishFisherVar95Amount: null,
      rsi14: null,
      stochastic14: null,
      obvValue: null,
      obvTrend: null,
      correlationMatrix: null,
      regime: null,
      factorExposure: null,
      sharpeRatioAnnual: null,
      sortinoRatioAnnual: null,
      returnSkewness: null,
      holdingRisk: [],
    };
  }

  const portfolioReturns: number[] = [];

  for (const date of selectedDates) {
    let dayReturn = 0;

    for (const key of usedKeys) {
      const tickerReturns = returnsByTicker.get(key);
      const r = tickerReturns?.get(date);
      if (r == null || !Number.isFinite(r)) {
        continue;
      }
      const weight = usedValueTotal > 0 ? (valueByTicker.get(key)?.value || 0) / usedValueTotal : 0;
      dayReturn += weight * r;
    }

    portfolioReturns.push(dayReturn);
  }

  const volatilityAnnualPct = pointsUsed >= 2 ? stdDev(portfolioReturns) * Math.sqrt(252) * 100 : null;
  const maxDrawdownPct = pointsUsed >= 2 ? calcMaxDrawdownFromReturns(portfolioReturns) * 100 : null;

  const var95Raw = portfolioReturns.length >= 20 ? percentile(portfolioReturns, 0.05) : null;
  const var95Pct = var95Raw != null ? Math.max(0, -var95Raw * 100) : null;
  const var95Amount = var95Pct != null ? (var95Pct / 100) * usedValueTotal : null;
  const cvar95Raw = portfolioReturns.length >= 20 ? expectedShortfall95(portfolioReturns) : null;
  const cvar95Pct = cvar95Raw != null ? Math.max(0, -cvar95Raw * 100) : null;
  const cvar95Amount = cvar95Pct != null ? (cvar95Pct / 100) * usedValueTotal : null;

  // Cornish-Fisher adjusted VaR
  const cfVar95Raw = cornishFisherVar95(portfolioReturns);
  const cornishFisherVar95Pct = cfVar95Raw != null ? Math.max(0, cfVar95Raw * 100) : null;
  const cornishFisherVar95Amount = cornishFisherVar95Pct != null ? (cornishFisherVar95Pct / 100) * usedValueTotal : null;
  const syntheticPortfolioCurve = buildSyntheticPriceSeriesFromReturns(portfolioReturns, usedValueTotal);
  const rsi14 = computeRsi(syntheticPortfolioCurve, 14);
  const stochastic14 = computeStochastic(syntheticPortfolioCurve, 14);
  const obvProxy = computeObvProxy(syntheticPortfolioCurve);

  // Correlation matrix (top 10 holdings by value)
  const correlationMatrix = calcCorrelationMatrix(returnsByTicker, valueByTicker, selectedDates);

  let benchmarkPointsUsed = 0;
  let betaToBenchmark: number | null = null;
  let trackingErrorAnnualPct: number | null = null;
  let correlationToBenchmark: number | null = null;

  // Shared with the per-holding pass below so each holding's beta is measured
  // against the same benchmark the portfolio's is.
  let benchmarkReturnsByDate: Map<string, number> | undefined;
  const benchmarkSeries = await fetchAsx200SeriesFromYahoo(windowSettings.yahooRange);
  if (benchmarkSeries && benchmarkSeries.length >= 2) {
    const rawBenchmarkReturns = calculateReturnsFromPrices(benchmarkSeries);
    const cleanedBenchmarkReturns = cleanReturnsForRisk(rawBenchmarkReturns);
    const benchmarkMap = new Map(cleanedBenchmarkReturns.map((point) => [point.date, point.value]));
    benchmarkReturnsByDate = benchmarkMap;
    const portfolioReturnByDate = new Map(selectedDates.map((date, index) => [date, portfolioReturns[index]]));
    const benchmarkAlignedDates = selectedDates.filter((date) => benchmarkMap.has(date));
    const portfolioAlignedReturns: number[] = [];
    const benchmarkAlignedReturns: number[] = [];

    for (const date of benchmarkAlignedDates) {
      const benchmarkReturn = benchmarkMap.get(date);
      const portfolioReturn = portfolioReturnByDate.get(date);

      if (
        benchmarkReturn == null ||
        portfolioReturn == null ||
        !Number.isFinite(benchmarkReturn) ||
        !Number.isFinite(portfolioReturn)
      ) {
        continue;
      }

      portfolioAlignedReturns.push(portfolioReturn);
      benchmarkAlignedReturns.push(benchmarkReturn);
    }

    benchmarkPointsUsed = portfolioAlignedReturns.length;

    if (benchmarkPointsUsed >= 2) {
      const cov = covariance(portfolioAlignedReturns, benchmarkAlignedReturns);
      const benchmarkVar = stdDev(benchmarkAlignedReturns) ** 2;
      const portfolioStd = stdDev(portfolioAlignedReturns);
      const benchmarkStd = stdDev(benchmarkAlignedReturns);
      const activeReturns = portfolioAlignedReturns.map(
        (value, index) => value - benchmarkAlignedReturns[index],
      );

      betaToBenchmark = cov != null && benchmarkVar > 0 ? cov / benchmarkVar : null;
      trackingErrorAnnualPct = activeReturns.length >= 2 ? stdDev(activeReturns) * Math.sqrt(252) * 100 : null;
      correlationToBenchmark =
        cov != null && portfolioStd > 0 && benchmarkStd > 0
          ? cov / (portfolioStd * benchmarkStd)
          : null;
    }
  }

  // Regime detection — try VIX first, fall back to annualised portfolio volatility
  let regime: { vix: number | null; label: string; cssClass: string } | null = null;
  const vixSeries = await fetchYahooSeriesBySymbol("^VIX", windowSettings.yahooRange);
  if (vixSeries && vixSeries.length > 0) {
    const latestVix = vixSeries[vixSeries.length - 1].close;
    const vixLabel = latestVix < 15 ? "Risk-On" : latestVix < 25 ? "Neutral" : "Risk-Off";
    const vixCssClass = latestVix < 15 ? "accent" : latestVix < 25 ? "purple" : "danger";
    regime = { vix: latestVix, label: vixLabel, cssClass: vixCssClass };
  } else if (volatilityAnnualPct != null) {
    // Fallback: classify using annualised portfolio vol (low <12%, high >25%)
    const volPct = volatilityAnnualPct;
    const vixLabel = volPct < 12 ? "Risk-On" : volPct < 25 ? "Neutral" : "Risk-Off";
    const vixCssClass = volPct < 12 ? "accent" : volPct < 25 ? "purple" : "danger";
    regime = { vix: null, label: vixLabel, cssClass: vixCssClass };
  }

  // Factor exposure — size factor via ASX Small Ords (^AXSO) as SMB proxy
  let sizeBeta: number | null = null;
  const smallOrdsSeries = await fetchYahooSeriesBySymbol("^AXSO", windowSettings.yahooRange);
  if (smallOrdsSeries && smallOrdsSeries.length >= 2 && benchmarkPointsUsed >= 2) {
    const rawSmallOrdsReturns = calculateReturnsFromPrices(smallOrdsSeries);
    const cleanedSmallOrdsReturns = cleanReturnsForRisk(rawSmallOrdsReturns);
    const smallOrdsMap = new Map(cleanedSmallOrdsReturns.map((p) => [p.date, p.value]));
    const benchmarkMap2 = new Map(
      cleanReturnsForRisk(calculateReturnsFromPrices(
        (await fetchAsx200SeriesFromYahoo(windowSettings.yahooRange)) || []
      )).map((p) => [p.date, p.value])
    );
    const portfolioReturnByDate2 = new Map(selectedDates.map((date, i) => [date, portfolioReturns[i]]));
    const smbDates = selectedDates.filter((d) => smallOrdsMap.has(d) && benchmarkMap2.has(d) && portfolioReturnByDate2.has(d));
    if (smbDates.length >= 10) {
      const smbReturns = smbDates.map((d) => (smallOrdsMap.get(d) || 0) - (benchmarkMap2.get(d) || 0));
      const portfolioForSmb = smbDates.map((d) => portfolioReturnByDate2.get(d) || 0);
      const smbCov = covariance(portfolioForSmb, smbReturns);
      const smbVar = stdDev(smbReturns) ** 2;
      sizeBeta = smbCov != null && smbVar > 0 ? smbCov / smbVar : null;
    }
  }
  const factorExposure = { marketBeta: betaToBenchmark, sizeBeta };

  const noteParts = [
    `Estimated from Yahoo adjusted-close history with date-aligned returns and current portfolio weights (${windowSettings.label} window).`,
    "This is less accurate than your own portfolio snapshot history.",
  ];

  // What the figures were measured on, before anything about how.
  noteParts.push(...basisNotes);

  // Said once, where it matters: these figures are AUD-denominated throughout,
  // or they say why they are not.
  if (currencyNote) noteParts.push(currencyNote);
  else if (needsFx) {
    noteParts.push("US and crypto returns are converted to AUD through AUD/USD, so currency "
      + "movement counts toward these figures as it does in the account.");
  }

  if (portfolioReturns.length < 20) {
    noteParts.push("VaR needs at least 20 return points in the selected window.");
  }

  if (failedTickers.length > 0) {
    noteParts.push(`Missing history for: ${failedTickers.join(", ")}` + ".");
  }

  if (outlierReturnsRemoved > 0) {
    noteParts.push(`Filtered ${outlierReturnsRemoved} extreme daily return outlier(s).`);
  }

  if (benchmarkPointsUsed < 2) {
    noteParts.push("Not enough benchmark overlap to estimate beta/tracking error.");
  }

  /*
   * The same measures, per holding.
   *
   * returnsByTicker and selectedDates are the series and the aligned dates the
   * portfolio figures above were blended from, so these rows describe exactly
   * the same period and the risk contributions sum to the portfolio's own.
   */
  const holdingRisk = computeHoldingRisk(
    [...valueByTicker.entries()].map(([key, h]) => ({ key, ticker: h.ticker, label: h.label, value: h.value })),
    returnsByTicker,
    selectedDates,
    benchmarkReturnsByDate,
  );

  return {
    source: "yahoo_estimate",
    lessAccurateThanSnapshots: true,
    basis: usedBasis,
    note: noteParts.join(" "),
    benchmarkSymbol,
    benchmarkName,
    riskWindow,
    pointsTarget: windowSettings.maxPoints,
    pointsUsed,
    returnsCount: portfolioReturns.length,
    benchmarkPointsUsed,
    usedTickers,
    failedTickers,
    notPriced: Array.from(nonLiveLabels),
    volatilityAnnualPct,
    maxDrawdownPct,
    var95Pct,
    var95Amount,
    cvar95Pct,
    cvar95Amount,
    betaToBenchmark,
    trackingErrorAnnualPct,
    correlationToBenchmark,
    outlierReturnsRemoved,
    cornishFisherVar95Pct,
    cornishFisherVar95Amount,
    rsi14,
    stochastic14,
    obvValue: obvProxy.value,
    obvTrend: obvProxy.trend,
    correlationMatrix,
    regime,
    factorExposure,
    sharpeRatioAnnual: null,
    sortinoRatioAnnual: null,
    returnSkewness: null,
    holdingRisk,
  };
}

/**
 * Remove only the holdings imported from one source, leaving every other
 * source untouched. Used to clear broker-synced positions (e.g. the Alpaca
 * paper book) without wiping real broker, super or crypto imports.
 */
export function clearPortfolioSource(userId: string, source: DataSource): PortfolioState {
  const db = getDb();
  const normalizedSource: DataSource = normalizeSource(source);
  const scopedPattern = userLikePattern(userId);

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM holdings WHERE source = ? AND id LIKE ?").run(normalizedSource, scopedPattern);

    // Record where the book changed. Every snapshot up to here describes a
    // portfolio that included this source, so none of them is comparable to
    // what comes next — without this marker the drop in total value reads as
    // a market loss the user never took.
    const remaining = db
      .prepare("SELECT COALESCE(SUM(value), 0) AS total FROM holdings WHERE id LIKE ?")
      .get(scopedPattern) as { total: number };
    const nowIso = new Date().toISOString();
    db.prepare(`
      INSERT INTO snapshots (date, value, composition)
      VALUES (?, ?, ?)
      ON CONFLICT(date) DO UPDATE SET value = excluded.value, composition = excluded.composition
    `).run(scopeId(userId, nowIso), sanitizeNumber(remaining.total), compositionFingerprint(db, userId));

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return readPortfolioState(userId);
}

export function clearPortfolioData(userId: string): PortfolioState {
  const db = getDb();
  const scopedPattern = userLikePattern(userId);

  db.exec("BEGIN IMMEDIATE");

  try {
    db.prepare("DELETE FROM holdings WHERE id LIKE ?").run(scopedPattern);
    db.prepare("DELETE FROM snapshots WHERE date LIKE ?").run(scopedPattern);
    db.prepare("DELETE FROM meta WHERE key LIKE ?").run(scopedPattern);
    db.prepare("DELETE FROM price_dip_alerts WHERE user_id = ?").run(userId);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return {
    holdings: [],
    snapshots: [],
    updatedAt: "",
    lastPriceRefreshAt: "",
  };
}

export function createAuthUser(
  email: string,
  passwordHash: string,
  displayName: string,
  termsAcceptedAt: string,
): AuthPublicUser {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const normalizedEmail = normalizeEmail(email);
  const acceptedAt = sanitizeString(termsAcceptedAt, nowIso);

  const row = {
    id: crypto.randomUUID(),
    email: normalizedEmail,
    display_name: sanitizeString(displayName, normalizedEmail.split("@")[0] || "User"),
    password_hash: passwordHash,
    created_at: nowIso,
    terms_accepted_at: acceptedAt,
    email_verified_at: null,
  };

  db.prepare(`
    INSERT INTO users (id, email, display_name, password_hash, created_at, terms_accepted_at, email_verified_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(row.id, row.email, row.display_name, row.password_hash, row.created_at, row.terms_accepted_at, row.email_verified_at);

  return toPublicUser(row as UserRow);
}

export function findAuthUserById(userId: string): AuthPublicUser | null {
  const db = getDb();

  const row = db
    .prepare("SELECT id, email, display_name, password_hash, created_at FROM users WHERE id = ? LIMIT 1")
    .get(userId) as UserRow | undefined;

  if (!row) {
    return null;
  }

  return toPublicUser(row);
}

export function findAuthUserByEmail(email: string): AuthUserWithPassword | null {
  const db = getDb();
  const normalizedEmail = normalizeEmail(email);

  const row = db
    .prepare(`
      SELECT id, email, display_name, password_hash, created_at, email_verified_at
      FROM users
      WHERE email = ?
    `)
    .get(normalizedEmail) as UserRow | undefined;

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at,
    passwordHash: row.password_hash,
    emailVerifiedAt: row.email_verified_at ?? null,
  };
}

export function listAllUsers(): { id: string; email: string; displayName: string; createdAt: string; emailVerifiedAt: string | null }[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, email, display_name, created_at, email_verified_at FROM users ORDER BY created_at DESC",
    )
    .all() as { id: string; email: string; display_name: string; created_at: string; email_verified_at: string | null }[];
  return rows.map((r) => ({
    id: r.id,
    email: r.email,
    displayName: r.display_name,
    createdAt: r.created_at,
    emailVerifiedAt: r.email_verified_at ?? null,
  }));
}

export function listUsersWithEnabledDipAlerts(): AuthPublicUser[] {
  const db = getDb();

  const rows = db
    .prepare(`
      SELECT DISTINCT u.id, u.email, u.display_name, u.created_at
      FROM users u
      INNER JOIN price_dip_alerts a ON a.user_id = u.id
      WHERE a.enabled = 1
      ORDER BY u.created_at ASC
    `)
    .all() as UserRow[];

  return rows.map(toPublicUser);
}

export function createAuthSession(userId: string, tokenHash: string, expiresAt: string): void {
  const db = getDb();
  const nowIso = new Date().toISOString();

  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(token_hash) DO UPDATE SET
      user_id = excluded.user_id,
      expires_at = excluded.expires_at,
      created_at = excluded.created_at
  `).run(tokenHash, userId, expiresAt, nowIso);
}

export function deleteAuthSession(tokenHash: string): void {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export function clearExpiredAuthSessions(): void {
  const db = getDb();
  const nowIso = new Date().toISOString();
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(nowIso);
}

export function findAuthSessionUserByTokenHash(tokenHash: string): AuthSessionUser | null {
  clearExpiredAuthSessions();

  const db = getDb();
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(`
      SELECT s.user_id, s.expires_at, u.email, u.display_name, u.created_at, u.email_verified_at
      FROM sessions s
      INNER JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at >= ?
      LIMIT 1
    `)
    .get(tokenHash, nowIso) as (SessionUserRow & { email_verified_at: string | null }) | undefined;

  if (!row) {
    return null;
  }

  return {
    id: row.user_id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at,
    sessionExpiresAt: row.expires_at,
    emailVerifiedAt: row.email_verified_at ?? null,
  };
}

function ensurePasswordResetSchema(db: DatabaseSync): void {
  db.exec(
    "CREATE TABLE IF NOT EXISTS password_resets (" +
      "token_hash TEXT PRIMARY KEY," +
      "user_id TEXT NOT NULL," +
      "expires_at TEXT NOT NULL," +
      "used_at TEXT," +
      "created_at TEXT NOT NULL," +
      "FOREIGN KEY(user_id) REFERENCES users(id)" +
    ");" +
    "CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets (user_id);" +
    "CREATE INDEX IF NOT EXISTS idx_password_resets_expires_at ON password_resets (expires_at);"
  );
}

function ensureEmailVerificationSchema(db: DatabaseSync): void {
  db.exec(
    "CREATE TABLE IF NOT EXISTS email_verifications (" +
      "token_hash TEXT PRIMARY KEY," +
      "user_id TEXT NOT NULL," +
      "expires_at TEXT NOT NULL," +
      "used_at TEXT," +
      "created_at TEXT NOT NULL," +
      "FOREIGN KEY(user_id) REFERENCES users(id)" +
    ");" +
    "CREATE INDEX IF NOT EXISTS idx_email_verifications_user_id ON email_verifications (user_id);" +
    "CREATE INDEX IF NOT EXISTS idx_email_verifications_expires_at ON email_verifications (expires_at);"
  );
}

export function deleteAuthSessionsByUserId(userId: string): void {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

export function createPasswordResetRecord(userId: string, tokenHash: string, expiresAt: string): void {
  const db = getDb();
  ensurePasswordResetSchema(db);
  const nowIso = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");

  try {
    db.prepare("DELETE FROM password_resets WHERE user_id = ? OR expires_at < ? OR used_at IS NOT NULL").run(userId, nowIso);
    db.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at, used_at, created_at) VALUES (?, ?, ?, NULL, ?)").run(
      tokenHash,
      userId,
      expiresAt,
      nowIso,
    );
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function consumePasswordResetRecord(tokenHash: string): { userId: string } | null {
  const db = getDb();
  ensurePasswordResetSchema(db);
  const nowIso = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");

  try {
    const row = db
      .prepare("SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ? LIMIT 1")
      .get(tokenHash) as { user_id: string; expires_at: string; used_at: string | null } | undefined;

    if (!row || row.used_at != null || row.expires_at < nowIso) {
      db.exec("COMMIT");
      return null;
    }

    db.prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ? AND used_at IS NULL").run(nowIso, tokenHash);
    db.exec("COMMIT");
    return { userId: row.user_id };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function createEmailVerificationRecord(userId: string, tokenHash: string, expiresAt: string): void {
  const db = getDb();
  ensureEmailVerificationSchema(db);
  const nowIso = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");

  try {
    db.prepare("DELETE FROM email_verifications WHERE user_id = ? OR expires_at < ? OR used_at IS NOT NULL").run(userId, nowIso);
    db.prepare("INSERT INTO email_verifications (token_hash, user_id, expires_at, used_at, created_at) VALUES (?, ?, ?, NULL, ?)").run(
      tokenHash,
      userId,
      expiresAt,
      nowIso,
    );
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function hasActiveEmailVerificationForUser(userId: string): boolean {
  const db = getDb();
  ensureEmailVerificationSchema(db);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      "SELECT 1 AS ok FROM email_verifications WHERE user_id = ? AND used_at IS NULL AND expires_at >= ? LIMIT 1",
    )
    .get(userId, nowIso) as { ok: number } | undefined;

  return Boolean(row?.ok);
}

export function consumeEmailVerificationRecord(tokenHash: string): { userId: string } | null {
  const db = getDb();
  ensureEmailVerificationSchema(db);
  const nowIso = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");

  try {
    const row = db
      .prepare("SELECT user_id, expires_at, used_at FROM email_verifications WHERE token_hash = ? LIMIT 1")
      .get(tokenHash) as { user_id: string; expires_at: string; used_at: string | null } | undefined;

    if (!row || row.used_at != null || row.expires_at < nowIso) {
      db.exec("COMMIT");
      return null;
    }

    db.prepare("UPDATE email_verifications SET used_at = ? WHERE token_hash = ? AND used_at IS NULL").run(nowIso, tokenHash);
    db.prepare("UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?").run(nowIso, row.user_id);
    db.exec("COMMIT");
    return { userId: row.user_id };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function updateAuthUserPasswordHash(userId: string, passwordHash: string): void {
  const db = getDb();
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(passwordHash, userId);
}

interface BillingSubscriptionPatchInput {
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  stripePriceId?: string | null;
  status?: string | null;
  currentPeriodEnd?: string | null;
}

interface PreSignupBillingPatchInput {
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  stripePriceId?: string | null;
  status?: string | null;
  currentPeriodEnd?: string | null;
  checkoutCompletedAt?: string | null;
}

export interface BillingSubscriptionUpsertInput extends BillingSubscriptionPatchInput {
  userId: string;
}

export interface PreSignupBillingUpsertInput extends PreSignupBillingPatchInput {
  email: string;
}

export type PlanTier = "none" | "free" | "plus" | "pro";

export interface UserEntitlements {
  planTier: PlanTier;
  proEnabled: boolean;
  subscriptionStatus: string | null;
}

const ACTIVE_SUBSCRIPTION_STATUSES = new Set(["active", "trialing"]);

function toOptionalNullableString(value: string | null | undefined): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toBillingSubscription(row: BillingSubscriptionRow): BillingSubscription {
  return {
    userId: row.user_id,
    stripeCustomerId: row.stripe_customer_id,
    stripeSubscriptionId: row.stripe_subscription_id,
    stripePriceId: row.stripe_price_id,
    status: row.stripe_status,
    currentPeriodEnd: row.current_period_end,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toPreSignupBillingEligibility(row: PreSignupBillingRow): PreSignupBillingEligibility {
  return {
    email: row.email,
    status: row.stripe_status,
    currentPeriodEnd: row.current_period_end,
    checkoutCompletedAt: row.checkout_completed_at,
    updatedAt: row.updated_at,
  };
}

export function readBillingSubscription(userId: string): BillingSubscription | null {
  const db = getDb();

  const row = db
    .prepare(
      "SELECT user_id, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_status, current_period_end, created_at, updated_at " +
        "FROM billing_subscriptions WHERE user_id = ? LIMIT 1",
    )
    .get(userId) as BillingSubscriptionRow | undefined;

  return row ? toBillingSubscription(row) : null;
}

export function findUserIdByStripeCustomerId(stripeCustomerId: string): string | null {
  const db = getDb();
  const normalizedCustomerId = toOptionalNullableString(stripeCustomerId);
  if (!normalizedCustomerId) {
    return null;
  }

  const row = db
    .prepare("SELECT user_id FROM billing_subscriptions WHERE stripe_customer_id = ? LIMIT 1")
    .get(normalizedCustomerId) as { user_id: string } | undefined;

  return row?.user_id || null;
}

export function findUserIdByStripeSubscriptionId(stripeSubscriptionId: string): string | null {
  const db = getDb();
  const normalizedSubscriptionId = toOptionalNullableString(stripeSubscriptionId);
  if (!normalizedSubscriptionId) {
    return null;
  }

  const row = db
    .prepare("SELECT user_id FROM billing_subscriptions WHERE stripe_subscription_id = ? LIMIT 1")
    .get(normalizedSubscriptionId) as { user_id: string } | undefined;

  return row?.user_id || null;
}

export function deleteUserAccountData(userId: string): boolean {
  const db = getDb();
  const scopedPattern = userLikePattern(userId);

  ensurePasswordResetSchema(db);
  ensureEmailVerificationSchema(db);

  const user = db.prepare("SELECT email FROM users WHERE id = ? LIMIT 1").get(userId) as { email: string } | undefined;
  if (!user) {
    return false;
  }

  const normalizedEmail = normalizeEmail(user.email);

  db.exec("BEGIN IMMEDIATE");

  try {
    db.prepare("DELETE FROM holdings WHERE id LIKE ?").run(scopedPattern);
    db.prepare("DELETE FROM snapshots WHERE date LIKE ?").run(scopedPattern);
    db.prepare("DELETE FROM meta WHERE key LIKE ?").run(scopedPattern);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM password_resets WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM email_verifications WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM price_dip_alerts WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM billing_subscriptions WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM pre_signup_billing WHERE email = ?").run(normalizedEmail);
    db.prepare("DELETE FROM users WHERE id = ?").run(userId);
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function hasActiveSubscription(record: { status: string | null; currentPeriodEnd: string | null }): boolean {
  const status = (record.status || "").toLowerCase();
  if (!ACTIVE_SUBSCRIPTION_STATUSES.has(status)) {
    return false;
  }

  if (record.currentPeriodEnd) {
    const periodEnd = new Date(record.currentPeriodEnd);
    if (!Number.isNaN(periodEnd.getTime()) && periodEnd.getTime() < Date.now()) {
      return false;
    }
  }

  return true;
}

function isTruthyEnvFlag(value: string | undefined): boolean {
  if (!value) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes" || normalized === "on";
}

function parseEmailList(value: string | undefined): Set<string> {
  if (!value) {
    return new Set();
  }

  return new Set(
    value
      .split(",")
      .map((item) => normalizeEmail(item))
      .filter((item) => item.length > 0),
  );
}

function readUserEmailById(userId: string): string | null {
  const db = getDb();
  const row = db.prepare("SELECT email FROM users WHERE id = ? LIMIT 1").get(userId) as { email: string } | undefined;
  return row?.email ? normalizeEmail(row.email) : null;
}

function toPriceDipAlertSetting(row: PriceDipAlertRow): PriceDipAlertSetting {
  return {
    id: row.id,
    ticker: row.ticker,
    dropPctThreshold: sanitizeNumber(row.drop_pct_threshold, 0),
    enabled: sanitizeNumber(row.enabled, 0) === 1,
    lastTriggeredAt: row.last_triggered_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function readPriceDipAlerts(userId: string): PriceDipAlertSetting[] {
  const db = getDb();

  const rows = db
    .prepare(`
      SELECT id, user_id, ticker, drop_pct_threshold, enabled, last_triggered_at, created_at, updated_at
      FROM price_dip_alerts
      WHERE user_id = ?
      ORDER BY ticker ASC
    `)
    .all(userId) as PriceDipAlertRow[];

  return rows.map(toPriceDipAlertSetting);
}

export function upsertPriceDipAlert(userId: string, input: PriceDipAlertUpsertInput): PriceDipAlertSetting {
  const db = getDb();
  const ticker = normalizeTicker(input.ticker);

  if (!ticker) {
    throw new Error("Ticker is required.");
  }

  const threshold = clampNumber(sanitizeNumber(input.dropPctThreshold, Number.NaN), 0.1, 90);
  if (!Number.isFinite(threshold)) {
    throw new Error("Drop threshold must be a valid number.");
  }

  const nowIso = new Date().toISOString();

  const existing = db
    .prepare(`
      SELECT id, user_id, ticker, drop_pct_threshold, enabled, last_triggered_at, created_at, updated_at
      FROM price_dip_alerts
      WHERE user_id = ? AND ticker = ?
      LIMIT 1
    `)
    .get(userId, ticker) as PriceDipAlertRow | undefined;

  const id = existing?.id ?? crypto.randomUUID();
  const createdAt = existing?.created_at ?? nowIso;

  db.prepare(`
    INSERT INTO price_dip_alerts (
      id, user_id, ticker, drop_pct_threshold, enabled, last_triggered_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, ticker) DO UPDATE SET
      drop_pct_threshold = excluded.drop_pct_threshold,
      enabled = excluded.enabled,
      updated_at = excluded.updated_at
  `).run(
    id,
    userId,
    ticker,
    threshold,
    input.enabled ? 1 : 0,
    existing?.last_triggered_at ?? null,
    createdAt,
    nowIso,
  );

  const row = db
    .prepare(`
      SELECT id, user_id, ticker, drop_pct_threshold, enabled, last_triggered_at, created_at, updated_at
      FROM price_dip_alerts
      WHERE user_id = ? AND ticker = ?
      LIMIT 1
    `)
    .get(userId, ticker) as PriceDipAlertRow | undefined;

  if (!row) {
    throw new Error("Failed to save dip alert.");
  }

  return toPriceDipAlertSetting(row);
}

export function deletePriceDipAlert(userId: string, ticker: string): void {
  const db = getDb();
  const normalizedTicker = normalizeTicker(ticker);
  if (!normalizedTicker) {
    return;
  }

  db.prepare("DELETE FROM price_dip_alerts WHERE user_id = ? AND ticker = ?").run(userId, normalizedTicker);
}

export function markPriceDipAlertTriggered(userId: string, ticker: string, triggeredAtIso: string): void {
  const db = getDb();
  const normalizedTicker = normalizeTicker(ticker);
  if (!normalizedTicker) {
    return;
  }

  db.prepare(`
    UPDATE price_dip_alerts
    SET last_triggered_at = ?, updated_at = ?
    WHERE user_id = ? AND ticker = ?
  `).run(triggeredAtIso, new Date().toISOString(), userId, normalizedTicker);
}

// ── Property & other manually-valued assets (net-worth layer, not holdings) ──

export interface OtherAsset {
  id: string;
  kind: string;
  label: string;
  value: number;
  costBase: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

interface OtherAssetRow {
  id: string;
  kind: string;
  label: string;
  value: number;
  cost_base: number;
  note: string;
  created_at: string;
  updated_at: string;
}

function toOtherAsset(row: OtherAssetRow): OtherAsset {
  return {
    id: row.id,
    kind: row.kind,
    label: row.label,
    value: row.value,
    costBase: row.cost_base,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function readOtherAssets(userId: string): OtherAsset[] {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT id, kind, label, value, cost_base, note, created_at, updated_at
      FROM other_assets
      WHERE user_id = ?
      ORDER BY value DESC, created_at ASC
    `)
    .all(userId) as OtherAssetRow[];
  return rows.map(toOtherAsset);
}

export function otherAssetsTotal(userId: string): number {
  const db = getDb();
  const row = db
    .prepare("SELECT COALESCE(SUM(value), 0) AS total FROM other_assets WHERE user_id = ?")
    .get(userId) as { total: number } | undefined;
  return row?.total ?? 0;
}

export interface OtherAssetInput {
  id?: string;
  kind?: string;
  label: string;
  value: number;
  costBase?: number;
  note?: string;
}

export function upsertOtherAsset(userId: string, input: OtherAssetInput): OtherAsset {
  const db = getDb();
  const label = (input.label ?? "").toString().trim().slice(0, 120);
  if (!label) {
    throw new Error("A label is required.");
  }
  const value = sanitizeNumber(input.value, Number.NaN);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Value must be a positive number.");
  }
  const costBaseRaw = input.costBase == null ? 0 : sanitizeNumber(input.costBase, 0);
  const costBase = Number.isFinite(costBaseRaw) && costBaseRaw >= 0 ? costBaseRaw : 0;
  const kind = (input.kind ?? "property").toString().trim().slice(0, 32) || "property";
  const note = (input.note ?? "").toString().trim().slice(0, 300);
  const nowIso = new Date().toISOString();

  const existing = input.id
    ? (db.prepare("SELECT * FROM other_assets WHERE id = ? AND user_id = ? LIMIT 1").get(input.id, userId) as OtherAssetRow | undefined)
    : undefined;

  const id = existing?.id ?? crypto.randomUUID();
  const createdAt = existing?.created_at ?? nowIso;

  db.prepare(`
    INSERT INTO other_assets (id, user_id, kind, label, value, cost_base, note, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      kind = excluded.kind,
      label = excluded.label,
      value = excluded.value,
      cost_base = excluded.cost_base,
      note = excluded.note,
      updated_at = excluded.updated_at
  `).run(id, userId, kind, label, value, costBase, note, createdAt, nowIso);

  const row = db
    .prepare("SELECT id, kind, label, value, cost_base, note, created_at, updated_at FROM other_assets WHERE id = ? AND user_id = ? LIMIT 1")
    .get(id, userId) as OtherAssetRow | undefined;
  if (!row) {
    throw new Error("Failed to save asset.");
  }
  return toOtherAsset(row);
}

export function deleteOtherAsset(userId: string, id: string): void {
  const db = getDb();
  if (!id) return;
  db.prepare("DELETE FROM other_assets WHERE user_id = ? AND id = ?").run(userId, id);
}

export function isFoundingFreeAccess(): boolean {
  /*
   * Growth mode: every account gets the whole product, free.
   *
   * On by default, deliberately, and not conditional on anything. The previous
   * version was opt-in via FOUNDING_FREE_ACCESS with a fallback that switched
   * itself off the moment Stripe was configured — reasonable logic that did the
   * wrong thing here, because the flag lives in render.yaml and this deployment
   * does not read that file, while the Stripe keys are set in the dashboard and
   * are. The result was every account except the allowlisted one landing on the
   * free tier: most of the research terminal hidden, imports capped at four
   * holdings, five AI questions a month.
   *
   * So the default is the decision rather than a consequence of which variables
   * happen to be present. Charging is the change that needs an explicit act:
   * set FOUNDING_FREE_ACCESS=0 and paid tiers are enforced again. Nothing else
   * turns this off — not a Stripe key, not a deploy, not a missing variable.
   */
  const flag = (process.env.FOUNDING_FREE_ACCESS || "").trim().toLowerCase();
  return !["0", "false", "off", "no"].includes(flag);
}

export function readUserEntitlements(userId: string): UserEntitlements {
  const subscription = readBillingSubscription(userId);
  const userEmail = readUserEmailById(userId);
  const proAccessEmails = parseEmailList(process.env.PRO_ACCESS_EMAILS);
  const isAllowlistedForPro = userEmail ? proAccessEmails.has(userEmail) : false;

  if (isAllowlistedForPro || isFoundingFreeAccess()) {
    return { planTier: "pro", proEnabled: true, subscriptionStatus: subscription?.status || null };
  }

  if (!subscription || !hasActiveSubscription({ status: subscription.status, currentPeriodEnd: subscription.currentPeriodEnd })) {
    return { planTier: "none", proEnabled: false, subscriptionStatus: subscription?.status || null };
  }

  const configuredProPriceId = (process.env.STRIPE_PRO_PRICE_ID || "").trim();
  const isProByPrice = configuredProPriceId.length > 0 && subscription.stripePriceId === configuredProPriceId;
  const allowProForStarter = isTruthyEnvFlag(process.env.PRO_ANALYTICS_FOR_STARTER);

  if (isProByPrice || allowProForStarter) {
    return { planTier: "pro", proEnabled: true, subscriptionStatus: subscription.status };
  }

  return { planTier: "plus", proEnabled: false, subscriptionStatus: subscription.status };
}

export function upsertBillingSubscriptionForUser(input: BillingSubscriptionUpsertInput): void {
  const db = getDb();

  const userExists = db.prepare("SELECT 1 AS ok FROM users WHERE id = ? LIMIT 1").get(input.userId) as { ok: number } | undefined;
  if (!userExists) {
    return;
  }

  const existing = db
    .prepare(
      "SELECT user_id, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_status, current_period_end, created_at, updated_at " +
        "FROM billing_subscriptions WHERE user_id = ? LIMIT 1",
    )
    .get(input.userId) as BillingSubscriptionRow | undefined;

  const nextStripeCustomerId = toOptionalNullableString(input.stripeCustomerId);
  const nextStripeSubscriptionId = toOptionalNullableString(input.stripeSubscriptionId);
  const nextStripePriceId = toOptionalNullableString(input.stripePriceId);
  const nextStatus = toOptionalNullableString(input.status);
  const nextCurrentPeriodEnd = toOptionalNullableString(input.currentPeriodEnd);

  const nowIso = new Date().toISOString();

  const merged = {
    userId: input.userId,
    stripeCustomerId: nextStripeCustomerId !== undefined ? nextStripeCustomerId : (existing?.stripe_customer_id ?? null),
    stripeSubscriptionId: nextStripeSubscriptionId !== undefined ? nextStripeSubscriptionId : (existing?.stripe_subscription_id ?? null),
    stripePriceId: nextStripePriceId !== undefined ? nextStripePriceId : (existing?.stripe_price_id ?? null),
    status: nextStatus !== undefined ? nextStatus : (existing?.stripe_status ?? null),
    currentPeriodEnd: nextCurrentPeriodEnd !== undefined ? nextCurrentPeriodEnd : (existing?.current_period_end ?? null),
    createdAt: existing?.created_at ?? nowIso,
    updatedAt: nowIso,
  };

  db.prepare(
    "INSERT INTO billing_subscriptions (" +
      "user_id, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_status, current_period_end, created_at, updated_at" +
    ") VALUES (?, ?, ?, ?, ?, ?, ?, ?) " +
    "ON CONFLICT(user_id) DO UPDATE SET " +
      "stripe_customer_id = excluded.stripe_customer_id, " +
      "stripe_subscription_id = excluded.stripe_subscription_id, " +
      "stripe_price_id = excluded.stripe_price_id, " +
      "stripe_status = excluded.stripe_status, " +
      "current_period_end = excluded.current_period_end, " +
      "updated_at = excluded.updated_at",
  ).run(
    merged.userId,
    merged.stripeCustomerId,
    merged.stripeSubscriptionId,
    merged.stripePriceId,
    merged.status,
    merged.currentPeriodEnd,
    merged.createdAt,
    merged.updatedAt,
  );
}

export function updateBillingSubscriptionByStripeCustomerId(stripeCustomerId: string, patch: BillingSubscriptionPatchInput): void {
  const db = getDb();
  const normalizedCustomerId = toOptionalNullableString(stripeCustomerId);

  if (!normalizedCustomerId) {
    return;
  }

  const row = db
    .prepare("SELECT user_id FROM billing_subscriptions WHERE stripe_customer_id = ? LIMIT 1")
    .get(normalizedCustomerId) as { user_id: string } | undefined;

  if (!row) {
    return;
  }

  upsertBillingSubscriptionForUser({
    userId: row.user_id,
    ...patch,
  });
}

export function updateBillingSubscriptionByStripeSubscriptionId(stripeSubscriptionId: string, patch: BillingSubscriptionPatchInput): void {
  const db = getDb();
  const normalizedSubscriptionId = toOptionalNullableString(stripeSubscriptionId);

  if (!normalizedSubscriptionId) {
    return;
  }

  const row = db
    .prepare("SELECT user_id FROM billing_subscriptions WHERE stripe_subscription_id = ? LIMIT 1")
    .get(normalizedSubscriptionId) as { user_id: string } | undefined;

  if (!row) {
    return;
  }

  upsertBillingSubscriptionForUser({
    userId: row.user_id,
    ...patch,
  });
}

export function upsertPreSignupBillingByEmail(input: PreSignupBillingUpsertInput): void {
  const db = getDb();
  const normalizedEmail = normalizeEmail(input.email);

  if (!normalizedEmail) {
    return;
  }

  const existing = db
    .prepare(
      "SELECT email, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_status, current_period_end, checkout_completed_at, created_at, updated_at " +
        "FROM pre_signup_billing WHERE email = ? LIMIT 1",
    )
    .get(normalizedEmail) as PreSignupBillingRow | undefined;

  const nextStripeCustomerId = toOptionalNullableString(input.stripeCustomerId);
  const nextStripeSubscriptionId = toOptionalNullableString(input.stripeSubscriptionId);
  const nextStripePriceId = toOptionalNullableString(input.stripePriceId);
  const nextStatus = toOptionalNullableString(input.status);
  const nextCurrentPeriodEnd = toOptionalNullableString(input.currentPeriodEnd);
  const nextCheckoutCompletedAt = toOptionalNullableString(input.checkoutCompletedAt);

  const nowIso = new Date().toISOString();

  const merged = {
    email: normalizedEmail,
    stripeCustomerId: nextStripeCustomerId !== undefined ? nextStripeCustomerId : (existing?.stripe_customer_id ?? null),
    stripeSubscriptionId: nextStripeSubscriptionId !== undefined ? nextStripeSubscriptionId : (existing?.stripe_subscription_id ?? null),
    stripePriceId: nextStripePriceId !== undefined ? nextStripePriceId : (existing?.stripe_price_id ?? null),
    status: nextStatus !== undefined ? nextStatus : (existing?.stripe_status ?? null),
    currentPeriodEnd: nextCurrentPeriodEnd !== undefined ? nextCurrentPeriodEnd : (existing?.current_period_end ?? null),
    checkoutCompletedAt: nextCheckoutCompletedAt !== undefined ? nextCheckoutCompletedAt : (existing?.checkout_completed_at ?? null),
    createdAt: existing?.created_at ?? nowIso,
    updatedAt: nowIso,
  };

  db.prepare(
    "INSERT INTO pre_signup_billing (" +
      "email, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_status, current_period_end, checkout_completed_at, created_at, updated_at" +
    ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) " +
    "ON CONFLICT(email) DO UPDATE SET " +
      "stripe_customer_id = excluded.stripe_customer_id, " +
      "stripe_subscription_id = excluded.stripe_subscription_id, " +
      "stripe_price_id = excluded.stripe_price_id, " +
      "stripe_status = excluded.stripe_status, " +
      "current_period_end = excluded.current_period_end, " +
      "checkout_completed_at = excluded.checkout_completed_at, " +
      "updated_at = excluded.updated_at",
  ).run(
    merged.email,
    merged.stripeCustomerId,
    merged.stripeSubscriptionId,
    merged.stripePriceId,
    merged.status,
    merged.currentPeriodEnd,
    merged.checkoutCompletedAt,
    merged.createdAt,
    merged.updatedAt,
  );
}

export function updatePreSignupBillingByStripeCustomerId(stripeCustomerId: string, patch: PreSignupBillingPatchInput): void {
  const db = getDb();
  const normalizedCustomerId = toOptionalNullableString(stripeCustomerId);

  if (!normalizedCustomerId) {
    return;
  }

  const row = db
    .prepare("SELECT email FROM pre_signup_billing WHERE stripe_customer_id = ? LIMIT 1")
    .get(normalizedCustomerId) as { email: string } | undefined;

  if (!row) {
    return;
  }

  upsertPreSignupBillingByEmail({
    email: row.email,
    ...patch,
  });
}

export function updatePreSignupBillingByStripeSubscriptionId(stripeSubscriptionId: string, patch: PreSignupBillingPatchInput): void {
  const db = getDb();
  const normalizedSubscriptionId = toOptionalNullableString(stripeSubscriptionId);

  if (!normalizedSubscriptionId) {
    return;
  }

  const row = db
    .prepare("SELECT email FROM pre_signup_billing WHERE stripe_subscription_id = ? LIMIT 1")
    .get(normalizedSubscriptionId) as { email: string } | undefined;

  if (!row) {
    return;
  }

  upsertPreSignupBillingByEmail({
    email: row.email,
    ...patch,
  });
}

export function readPreSignupBillingByEmail(email: string): PreSignupBillingEligibility | null {
  const db = getDb();
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return null;
  }

  const row = db
    .prepare(
      "SELECT email, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_status, current_period_end, checkout_completed_at, created_at, updated_at " +
        "FROM pre_signup_billing WHERE email = ? LIMIT 1",
    )
    .get(normalizedEmail) as PreSignupBillingRow | undefined;

  return row ? toPreSignupBillingEligibility(row) : null;
}

export function hasActivePreSignupBillingByEmail(email: string): boolean {
  const record = readPreSignupBillingByEmail(email);
  if (!record) {
    return false;
  }

  const status = (record.status || "").toLowerCase();
  if (!ACTIVE_SUBSCRIPTION_STATUSES.has(status)) {
    return false;
  }

  if (record.currentPeriodEnd) {
    const periodEnd = new Date(record.currentPeriodEnd);
    if (!Number.isNaN(periodEnd.getTime()) && periodEnd.getTime() < Date.now()) {
      return false;
    }
  }

  return true;
}

export function linkPreSignupBillingToUser(userId: string, email: string): void {
  const db = getDb();
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return;
  }

  const row = db
    .prepare(
      "SELECT email, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_status, current_period_end, checkout_completed_at, created_at, updated_at " +
        "FROM pre_signup_billing WHERE email = ? LIMIT 1",
    )
    .get(normalizedEmail) as PreSignupBillingRow | undefined;

  if (!row) {
    return;
  }

  upsertBillingSubscriptionForUser({
    userId,
    stripeCustomerId: row.stripe_customer_id,
    stripeSubscriptionId: row.stripe_subscription_id,
    stripePriceId: row.stripe_price_id,
    status: row.stripe_status,
    currentPeriodEnd: row.current_period_end,
  });
}

export function getDatabaseFilePath(): string {
  return DB_FILE;
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return Number.NaN;
  }

  return Math.min(max, Math.max(min, value));
}

/* ── Notifications ────────────────────────────────────────────────── */

interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

function toNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    body: row.body,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

export function createNotification(userId: string, type: string, title: string, body: string): Notification {
  const db = getDb();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  db.prepare(
    "INSERT INTO notifications (id, user_id, type, title, body, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(id, userId, type, title, body, createdAt);

  return { id, userId, type, title, body, readAt: null, createdAt };
}

export function readNotifications(userId: string, limit?: number): Notification[] {
  const db = getDb();
  const effectiveLimit = typeof limit === "number" && Number.isFinite(limit) && limit > 0 ? limit : 50;

  const rows = db
    .prepare(
      "SELECT id, user_id, type, title, body, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
    )
    .all(userId, effectiveLimit) as NotificationRow[];

  return rows.map(toNotification);
}

export function markNotificationRead(userId: string, notificationId: string): void {
  const db = getDb();
  const readAt = new Date().toISOString();

  db.prepare(
    "UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?",
  ).run(readAt, notificationId, userId);
}

export function countUnreadNotifications(userId: string): number {
  const db = getDb();

  const row = db
    .prepare("SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND read_at IS NULL")
    .get(userId) as { cnt: number } | undefined;

  return row?.cnt ?? 0;
}

/* ------------------------------------------------------------------ */
/*  TOTP / Two-Factor Authentication                                   */
/* ------------------------------------------------------------------ */

interface TotpRow {
  user_id: string;
  encrypted_secret: string;
  enabled: number;
  verified_at: string | null;
  recovery_codes: string | null;
  created_at: string;
}

export interface TotpRecord {
  userId: string;
  encryptedSecret: string;
  enabled: boolean;
  verifiedAt: string | null;
  recoveryCodes: string | null;
  createdAt: string;
}

function toTotpRecord(row: TotpRow): TotpRecord {
  return {
    userId: row.user_id,
    encryptedSecret: row.encrypted_secret,
    enabled: row.enabled === 1,
    verifiedAt: row.verified_at ?? null,
    recoveryCodes: row.recovery_codes ?? null,
    createdAt: row.created_at,
  };
}

export function saveTotpSecret(userId: string, encryptedSecret: string): void {
  const db = getDb();
  const nowIso = new Date().toISOString();

  db.prepare(`
    INSERT INTO user_totp (user_id, encrypted_secret, enabled, verified_at, recovery_codes, created_at)
    VALUES (?, ?, 0, NULL, NULL, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      encrypted_secret = excluded.encrypted_secret,
      enabled = 0,
      verified_at = NULL,
      recovery_codes = NULL,
      created_at = excluded.created_at
  `).run(userId, encryptedSecret, nowIso);
}

export function getTotpRecord(userId: string): TotpRecord | null {
  const db = getDb();

  const row = db
    .prepare("SELECT user_id, encrypted_secret, enabled, verified_at, recovery_codes, created_at FROM user_totp WHERE user_id = ?")
    .get(userId) as TotpRow | undefined;

  if (!row) {
    return null;
  }

  return toTotpRecord(row);
}

export function enableTotp(userId: string): void {
  const db = getDb();
  const nowIso = new Date().toISOString();

  db.prepare("UPDATE user_totp SET enabled = 1, verified_at = ? WHERE user_id = ?").run(nowIso, userId);
}

export function disableTotp(userId: string): void {
  const db = getDb();
  db.prepare("DELETE FROM user_totp WHERE user_id = ?").run(userId);
}

export function saveRecoveryCodes(userId: string, hashedCodes: string): void {
  const db = getDb();
  db.prepare("UPDATE user_totp SET recovery_codes = ? WHERE user_id = ?").run(hashedCodes, userId);
}

export function isUserTotpEnabled(userId: string): boolean {
  const db = getDb();

  const row = db
    .prepare("SELECT enabled FROM user_totp WHERE user_id = ?")
    .get(userId) as { enabled: number } | undefined;

  return row?.enabled === 1;
}

/* ------------------------------------------------------------------ */
/*  TOTP Challenge Tokens                                              */
/* ------------------------------------------------------------------ */

const TOTP_CHALLENGE_TTL_MS = 5 * 60 * 1000;

export function createTotpChallenge(userId: string): string {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + TOTP_CHALLENGE_TTL_MS).toISOString();
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  // Clean up expired challenges
  db.prepare("DELETE FROM totp_challenges WHERE expires_at < ?").run(nowIso);

  db.prepare(`
    INSERT INTO totp_challenges (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(tokenHash, userId, expiresAt, nowIso);

  return token;
}

export function consumeTotpChallenge(tokenRaw: string): { userId: string } | null {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const tokenHash = crypto.createHash("sha256").update(tokenRaw).digest("hex");

  db.exec("BEGIN IMMEDIATE");

  try {
    const row = db
      .prepare("SELECT user_id, expires_at FROM totp_challenges WHERE token_hash = ? LIMIT 1")
      .get(tokenHash) as { user_id: string; expires_at: string } | undefined;

    if (!row || row.expires_at < nowIso) {
      if (row) {
        db.prepare("DELETE FROM totp_challenges WHERE token_hash = ?").run(tokenHash);
      }
      db.exec("COMMIT");
      return null;
    }

    db.prepare("DELETE FROM totp_challenges WHERE token_hash = ?").run(tokenHash);
    db.exec("COMMIT");

    return { userId: row.user_id };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}


// ── AI usage tracking ──────────────────────────────────────────────────────────

function currentYearMonth(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getAiUsageThisMonth(userId: string): number {
  const db = getDb();
  const row = db
    .prepare("SELECT call_count FROM ai_usage WHERE user_id = ? AND month = ? LIMIT 1")
    .get(userId, currentYearMonth()) as { call_count: number } | undefined;
  return row?.call_count ?? 0;
}

export function incrementAiUsage(userId: string): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO ai_usage (user_id, month, call_count) VALUES (?, ?, 1) " +
      "ON CONFLICT(user_id, month) DO UPDATE SET call_count = call_count + 1",
  ).run(userId, currentYearMonth());
}

export interface AiConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export function reserveAiUsageIfAvailable(userId: string, monthlyLimit: number): { allowed: boolean; used: number } {
  const db = getDb();
  const month = currentYearMonth();
  if (monthlyLimit === -1) {
    return { allowed: true, used: getAiUsageThisMonth(userId) };
  }
  db.prepare(
    "INSERT INTO ai_usage (user_id, month, call_count) VALUES (?, ?, 1) " +
      "ON CONFLICT(user_id, month) DO UPDATE SET call_count = call_count + 1",
  ).run(userId, month);
  const used = getAiUsageThisMonth(userId);
  if (used > monthlyLimit) {
    db.prepare(
      "UPDATE ai_usage SET call_count = call_count - 1 WHERE user_id = ? AND month = ?",
    ).run(userId, month);
    return { allowed: false, used: used - 1 };
  }
  return { allowed: true, used };
}

export function releaseReservedAiUsage(userId: string): void {
  const db = getDb();
  db.prepare(
    "UPDATE ai_usage SET call_count = MAX(0, call_count - 1) WHERE user_id = ? AND month = ?",
  ).run(userId, currentYearMonth());
}

function ensureAiConversationSchema(db: DatabaseSync): void {
  db.exec(
    "CREATE TABLE IF NOT EXISTS ai_conversation_messages (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT," +
      "user_id TEXT NOT NULL," +
      "conversation_id TEXT NOT NULL," +
      "role TEXT NOT NULL," +
      "content TEXT NOT NULL," +
      "created_at TEXT NOT NULL" +
    ")",
  );
  db.exec("CREATE INDEX IF NOT EXISTS idx_ai_conv_user_conv ON ai_conversation_messages (user_id, conversation_id, id)");
}

export function getAiConversation(userId: string, conversationId: string, limit: number): AiConversationMessage[] {
  const db = getDb();
  ensureAiConversationSchema(db);
  const rows = db
    .prepare(
      "SELECT role, content FROM ai_conversation_messages " +
        "WHERE user_id = ? AND conversation_id = ? ORDER BY id DESC LIMIT ?",
    )
    .all(userId, conversationId, limit) as { role: string; content: string }[];
  return rows.reverse().map((r) => ({ role: r.role as "user" | "assistant", content: r.content }));
}

export function appendAiMessage(userId: string, conversationId: string, role: "user" | "assistant", content: string): void {
  const db = getDb();
  ensureAiConversationSchema(db);
  db.prepare(
    "INSERT INTO ai_conversation_messages (user_id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(userId, conversationId, role, content, new Date().toISOString());
}

export function hasProcessedWebhookEvent(eventId: string): boolean {
  const db = getDb();
  const row = db
    .prepare("SELECT 1 AS ok FROM processed_webhook_events WHERE event_id = ? LIMIT 1")
    .get(eventId) as { ok: number } | undefined;
  return row !== undefined;
}

export function markWebhookEventProcessed(eventId: string, eventType: string): void {
  const db = getDb();
  db.prepare(
    "INSERT OR IGNORE INTO processed_webhook_events (event_id, event_type, processed_at) VALUES (?, ?, ?)",
  ).run(eventId, eventType, new Date().toISOString());
}

export function findUserByStripeCustomerId(stripeCustomerId: string): AuthUserWithPassword | null {
  const db = getDb();
  const normalized = (stripeCustomerId || "").trim();
  if (!normalized) {
    return null;
  }

  const row = db
    .prepare(
      "SELECT u.id, u.email, u.display_name, u.password_hash, u.created_at, u.email_verified_at " +
      "FROM billing_subscriptions bs " +
      "JOIN users u ON u.id = bs.user_id " +
      "WHERE bs.stripe_customer_id = ? LIMIT 1",
    )
    .get(normalized) as (UserRow & { email_verified_at: string | null }) | undefined;

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at,
    passwordHash: row.password_hash,
    emailVerifiedAt: row.email_verified_at ?? null,
  };
}

export function runInDbTransaction(fn: () => void): void {
  const db = getDb();
  db.exec("BEGIN");
  try {
    fn();
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

interface TradingMemoryRow {
  strategy: string;
  lessons: string;
  updated_at: string;
}

export interface TradingMemory {
  strategy: string;
  lessons: string[];
  updatedAt: string;
}

export function readTradingMemory(): TradingMemory | null {
  const db = getDb();
  const row = db.prepare("SELECT strategy, lessons, updated_at FROM trading_memory WHERE id = 'myrmidon'").get() as TradingMemoryRow | undefined;
  if (!row) return null;
  let lessons: string[] = [];
  try { lessons = JSON.parse(row.lessons) as string[]; } catch { lessons = []; }
  return { strategy: row.strategy, lessons, updatedAt: row.updated_at };
}

export function writeTradingMemory(strategy: string, lessons: string[]): void {
  const db = getDb();
  const updatedAt = new Date().toISOString();
  const lessonsJson = JSON.stringify(lessons.slice(-20));
  db.prepare(
    "INSERT INTO trading_memory (id, strategy, lessons, updated_at) VALUES ('myrmidon', ?, ?, ?) ON CONFLICT(id) DO UPDATE SET strategy=excluded.strategy, lessons=excluded.lessons, updated_at=excluded.updated_at"
  ).run(strategy, lessonsJson, updatedAt);
}

export interface TradingDecision {
  id: number;
  created_at: string;
  user_message: string;
  tool_calls: string;
  ai_response: string;
  model: string;
  equity_usd: string | null;
  cash_usd: string | null;
  outcome_note: string;
}

export function insertTradingDecision(d: {
  user_message: string;
  tool_calls: Array<{ name: string; input: Record<string, unknown>; output_preview: string }>;
  ai_response: string;
  model: string;
  equity_usd?: string | null;
  cash_usd?: string | null;
}): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO trading_decisions (created_at, user_message, tool_calls, ai_response, model, equity_usd, cash_usd) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(
    new Date().toISOString(),
    d.user_message.slice(0, 2000),
    JSON.stringify(d.tool_calls),
    d.ai_response.slice(0, 8000),
    d.model,
    d.equity_usd ?? null,
    d.cash_usd ?? null,
  );
}

export function listTradingDecisions(limit = 50): TradingDecision[] {
  const db = getDb();
  return db.prepare(
    "SELECT id, created_at, user_message, tool_calls, ai_response, model, equity_usd, cash_usd, outcome_note FROM trading_decisions ORDER BY id DESC LIMIT ?"
  ).all(limit) as TradingDecision[];
}

// ── Strategy engine ──────────────────────────────────────────────────────────

export type StrategyMode = "dip_buyer" | "momentum" | "index_rotator" | "custom";
export type RiskTolerance = "conservative" | "balanced" | "aggressive";

export interface TradingStrategyConfig {
  mode: StrategyMode;
  custom_prompt: string;
  enabled: boolean;
  autopilot: boolean;
  max_position_pct: number;
  max_trades_per_run: number;
  max_daily_spend_usd: number;
  market_hours_only: boolean;
  risk_tolerance: RiskTolerance;
  watchlist: string[];
  updated_at: string;
}

interface TradingStrategyRow {
  mode: string;
  custom_prompt: string;
  enabled: number;
  autopilot: number;
  max_position_pct: number;
  max_trades_per_run: number;
  max_daily_spend_usd: number;
  market_hours_only: number;
  risk_tolerance: string;
  watchlist: string;
  updated_at: string;
}

const STRATEGY_MODES: StrategyMode[] = ["dip_buyer", "momentum", "index_rotator", "custom"];
const RISK_TOLERANCES: RiskTolerance[] = ["conservative", "balanced", "aggressive"];

export function readTradingStrategy(): TradingStrategyConfig | null {
  const db = getDb();
  const row = db.prepare(
    "SELECT mode, custom_prompt, enabled, autopilot, max_position_pct, max_trades_per_run, max_daily_spend_usd, market_hours_only, risk_tolerance, watchlist, updated_at FROM trading_strategy WHERE id = 'active'"
  ).get() as TradingStrategyRow | undefined;
  if (!row) return null;
  let watchlist: string[] = [];
  try { watchlist = JSON.parse(row.watchlist) as string[]; } catch { watchlist = []; }
  return {
    mode: STRATEGY_MODES.includes(row.mode as StrategyMode) ? row.mode as StrategyMode : "dip_buyer",
    custom_prompt: row.custom_prompt,
    enabled: row.enabled === 1,
    autopilot: row.autopilot === 1,
    max_position_pct: row.max_position_pct,
    max_trades_per_run: row.max_trades_per_run,
    max_daily_spend_usd: row.max_daily_spend_usd,
    market_hours_only: row.market_hours_only === 1,
    risk_tolerance: RISK_TOLERANCES.includes(row.risk_tolerance as RiskTolerance) ? row.risk_tolerance as RiskTolerance : "balanced",
    watchlist,
    updated_at: row.updated_at,
  };
}

export function writeTradingStrategy(c: Omit<TradingStrategyConfig, "updated_at">): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO trading_strategy (id, mode, custom_prompt, enabled, autopilot, max_position_pct, max_trades_per_run, max_daily_spend_usd, market_hours_only, risk_tolerance, watchlist, updated_at)
     VALUES ('active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       mode=excluded.mode, custom_prompt=excluded.custom_prompt, enabled=excluded.enabled, autopilot=excluded.autopilot,
       max_position_pct=excluded.max_position_pct, max_trades_per_run=excluded.max_trades_per_run,
       max_daily_spend_usd=excluded.max_daily_spend_usd, market_hours_only=excluded.market_hours_only,
       risk_tolerance=excluded.risk_tolerance, watchlist=excluded.watchlist, updated_at=excluded.updated_at`
  ).run(
    c.mode, c.custom_prompt.slice(0, 2000), c.enabled ? 1 : 0, c.autopilot ? 1 : 0,
    c.max_position_pct, c.max_trades_per_run, c.max_daily_spend_usd, c.market_hours_only ? 1 : 0,
    c.risk_tolerance, JSON.stringify(c.watchlist.slice(0, 30)), new Date().toISOString(),
  );
}

export interface StrategyRun {
  id: number;
  created_at: string;
  trigger: string;
  status: string;
  summary: string;
  assessment: string;
  actions: string;
  model: string;
  equity_usd: string | null;
}

export function insertStrategyRun(r: {
  trigger: string;
  status: string;
  summary: string;
  assessment: string;
  actions: unknown[];
  model: string;
  equity_usd?: string | null;
}): number {
  const db = getDb();
  const res = db.prepare(
    "INSERT INTO strategy_runs (created_at, trigger, status, summary, assessment, actions, model, equity_usd) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    new Date().toISOString(), r.trigger, r.status, r.summary.slice(0, 1000),
    r.assessment.slice(0, 4000), JSON.stringify(r.actions), r.model, r.equity_usd ?? null,
  ) as { lastInsertRowid: number | bigint };
  return Number(res.lastInsertRowid);
}

export function listStrategyRuns(limit = 20): StrategyRun[] {
  const db = getDb();
  return db.prepare(
    "SELECT id, created_at, trigger, status, summary, assessment, actions, model, equity_usd FROM strategy_runs ORDER BY id DESC LIMIT ?"
  ).all(limit) as StrategyRun[];
}

export interface PendingTrade {
  id: number;
  created_at: string;
  run_id: number | null;
  symbol: string;
  side: string;
  qty: number;
  est_price: number | null;
  reason: string;
  status: string;
  execute_after: string;
  resolved_at: string | null;
  order_id: string | null;
  note: string;
}

export function insertPendingTrade(t: {
  run_id: number | null;
  symbol: string;
  side: "buy" | "sell";
  qty: number;
  est_price: number | null;
  reason: string;
  execute_after: string;
}): number {
  const db = getDb();
  const res = db.prepare(
    "INSERT INTO pending_trades (created_at, run_id, symbol, side, qty, est_price, reason, status, execute_after) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)"
  ).run(new Date().toISOString(), t.run_id, t.symbol, t.side, t.qty, t.est_price, t.reason.slice(0, 500), t.execute_after) as { lastInsertRowid: number | bigint };
  return Number(res.lastInsertRowid);
}

export function listPendingTrades(limit = 30): PendingTrade[] {
  const db = getDb();
  return db.prepare(
    "SELECT id, created_at, run_id, symbol, side, qty, est_price, reason, status, execute_after, resolved_at, order_id, note FROM pending_trades ORDER BY id DESC LIMIT ?"
  ).all(limit) as PendingTrade[];
}

export function listDuePendingTrades(): PendingTrade[] {
  const db = getDb();
  return db.prepare(
    "SELECT id, created_at, run_id, symbol, side, qty, est_price, reason, status, execute_after, resolved_at, order_id, note FROM pending_trades WHERE status = 'pending' AND execute_after <= ? ORDER BY id ASC"
  ).all(new Date().toISOString()) as PendingTrade[];
}

export function getPendingTrade(id: number): PendingTrade | null {
  const db = getDb();
  const row = db.prepare(
    "SELECT id, created_at, run_id, symbol, side, qty, est_price, reason, status, execute_after, resolved_at, order_id, note FROM pending_trades WHERE id = ?"
  ).get(id) as PendingTrade | undefined;
  return row ?? null;
}

export function resolvePendingTrade(id: number, status: "executed" | "cancelled" | "failed" | "expired", note = "", orderId: string | null = null): void {
  const db = getDb();
  db.prepare(
    "UPDATE pending_trades SET status = ?, resolved_at = ?, note = ?, order_id = ? WHERE id = ? AND status = 'pending'"
  ).run(status, new Date().toISOString(), note.slice(0, 500), orderId, id);
}

export function sumExecutedBuyNotionalToday(): number {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const row = db.prepare(
    "SELECT COALESCE(SUM(qty * COALESCE(est_price, 0)), 0) AS total FROM pending_trades WHERE side = 'buy' AND status = 'executed' AND resolved_at >= ?"
  ).get(today + "T00:00:00.000Z") as { total: number };
  return row.total;
}

// ── Email ingestion ──────────────────────────────────────────────────────────

export interface IngestTradeRow {
  id: string;
  messageId: string;
  userId: string;
  createdAt: string;
  status: "pending" | "applied" | "rejected";
  broker: string;
  side: "buy" | "sell";
  ticker: string;
  units: number;
  unitPrice: number;
  total: number | null;
  brokerage: number | null;
  tradeDate: string | null;
  currency: string;
  confirmation: string | null;
  confidence: number;
  notes: string[];
}

/** The user's inbound alias token, created on first use. */
export function getOrCreateIngestToken(userId: string): string {
  const db = getDb();
  const existing = db.prepare("SELECT token FROM email_ingest_aliases WHERE user_id = ?").get(userId) as
    | { token: string }
    | undefined;
  if (existing) return existing.token;

  const token = crypto.randomBytes(16).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20);
  db.prepare("INSERT INTO email_ingest_aliases (user_id, token, created_at) VALUES (?, ?, ?)").run(
    userId,
    token,
    new Date().toISOString(),
  );
  return token;
}

/** Replace the alias, invalidating the old address. */
export function rotateIngestToken(userId: string): string {
  const db = getDb();
  const token = crypto.randomBytes(16).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO email_ingest_aliases (user_id, token, created_at, rotated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET token = excluded.token, rotated_at = excluded.rotated_at`,
  ).run(userId, token, now, now);
  return token;
}

export function findUserIdByIngestToken(token: string): string | null {
  const db = getDb();
  const row = db.prepare("SELECT user_id FROM email_ingest_aliases WHERE token = ?").get(token) as
    | { user_id: string }
    | undefined;
  return row?.user_id ?? null;
}

/** True when this exact body has already been ingested for this user. */
export function hasIngestedBody(userId: string, bodyHash: string): boolean {
  const db = getDb();
  const row = db
    .prepare("SELECT 1 AS hit FROM email_ingest_messages WHERE user_id = ? AND body_hash = ? LIMIT 1")
    .get(userId, bodyHash) as { hit: number } | undefined;
  return Boolean(row);
}

export function recordIngestMessage(input: {
  id: string;
  userId: string;
  fromAddress: string;
  subject: string;
  broker: string | null;
  status: string;
  reason: string;
  bodyHash: string;
}): void {
  getDb()
    .prepare(
      `INSERT INTO email_ingest_messages (id, user_id, received_at, from_address, subject, broker, status, reason, body_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.id,
      input.userId,
      new Date().toISOString(),
      input.fromAddress.slice(0, 320),
      input.subject.slice(0, 500),
      input.broker,
      input.status,
      input.reason.slice(0, 500),
      input.bodyHash,
    );
}

export function insertIngestTrades(
  messageId: string,
  userId: string,
  trades: Array<Omit<IngestTradeRow, "id" | "messageId" | "userId" | "createdAt" | "status">>,
): number {
  const db = getDb();
  const stmt = db.prepare(
    `INSERT INTO email_ingest_trades
       (id, message_id, user_id, created_at, status, broker, side, ticker, units, unit_price, total, brokerage, trade_date, currency, confirmation, confidence, notes)
     VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const now = new Date().toISOString();
  let inserted = 0;
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const t of trades) {
      stmt.run(
        crypto.randomUUID(), messageId, userId, now,
        t.broker, t.side, t.ticker, t.units, t.unitPrice,
        t.total, t.brokerage, t.tradeDate, t.currency, t.confirmation,
        t.confidence, JSON.stringify(t.notes ?? []),
      );
      inserted++;
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return inserted;
}

function mapIngestTrade(r: Record<string, unknown>): IngestTradeRow {
  let notes: string[] = [];
  try { notes = JSON.parse(String(r.notes ?? "[]")) as string[]; } catch { notes = []; }
  return {
    id: String(r.id), messageId: String(r.message_id), userId: String(r.user_id),
    createdAt: String(r.created_at), status: String(r.status) as IngestTradeRow["status"],
    broker: String(r.broker ?? ""), side: String(r.side) as "buy" | "sell",
    ticker: String(r.ticker), units: Number(r.units), unitPrice: Number(r.unit_price),
    total: r.total == null ? null : Number(r.total),
    brokerage: r.brokerage == null ? null : Number(r.brokerage),
    tradeDate: r.trade_date == null ? null : String(r.trade_date),
    currency: String(r.currency ?? "AUD"),
    confirmation: r.confirmation == null ? null : String(r.confirmation),
    confidence: Number(r.confidence ?? 1), notes,
  };
}

export function listIngestTrades(userId: string, status = "pending", limit = 100): IngestTradeRow[] {
  const capped = Math.min(Math.max(Math.trunc(limit) || 100, 1), 500);
  const rows = getDb()
    .prepare(
      `SELECT * FROM email_ingest_trades WHERE user_id = ? AND status = ?
       ORDER BY COALESCE(trade_date, created_at) DESC, created_at DESC LIMIT ?`,
    )
    .all(userId, status, capped) as Array<Record<string, unknown>>;
  return rows.map(mapIngestTrade);
}

export function getIngestTrades(userId: string, ids: string[]): IngestTradeRow[] {
  if (!ids.length) return [];
  const placeholders = ids.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT * FROM email_ingest_trades WHERE user_id = ? AND id IN (${placeholders})`)
    .all(userId, ...ids) as Array<Record<string, unknown>>;
  return rows.map(mapIngestTrade);
}

export function setIngestTradeStatus(userId: string, ids: string[], status: "applied" | "rejected"): number {
  if (!ids.length) return 0;
  const placeholders = ids.map(() => "?").join(",");
  const result = getDb()
    .prepare(
      `UPDATE email_ingest_trades SET status = ? WHERE user_id = ? AND status = 'pending' AND id IN (${placeholders})`,
    )
    .run(status, userId, ...ids) as { changes?: number | bigint };
  return Number(result.changes ?? 0);
}

export function listIngestMessages(userId: string, limit = 25): Array<Record<string, unknown>> {
  const capped = Math.min(Math.max(Math.trunc(limit) || 25, 1), 100);
  return getDb()
    .prepare("SELECT * FROM email_ingest_messages WHERE user_id = ? ORDER BY received_at DESC LIMIT ?")
    .all(userId, capped) as Array<Record<string, unknown>>;
}

// ── Fund look-through cache ─────────────────────────────────────────────────

export interface CachedComposition {
  ticker: string;
  fundName: string;
  route: string;
  source: string;
  asOf: string;
  constituents: unknown[];
  /** Absent for a fund's own filing, which covers the whole fund. */
  coveragePct: number | null;
  coverageNote: string | null;
  fetchedAt: string;
}

/**
 * How long a cached composition is served before being refreshed.
 *
 * N-PORT is published quarterly and an uploaded file does not change at all
 * until the user replaces it, so a week is well inside the data's own
 * resolution while still picking up a new filing without anyone intervening.
 */
const COMPOSITION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** A miss is cheap to re-check but pointless to re-check often. */
const MISS_TTL_MS = 3 * 24 * 60 * 60 * 1000;

export function readFundComposition(ticker: string, userId = ""): CachedComposition | null {
  // A user's own uploaded file outranks the shared public record.
  const row = getDb()
    .prepare(
      `SELECT * FROM fund_compositions
       WHERE ticker = ? AND user_id IN (?, '')
       ORDER BY CASE WHEN user_id = '' THEN 1 ELSE 0 END
       LIMIT 1`,
    )
    .get(ticker.toUpperCase(), userId) as Record<string, unknown> | undefined;
  if (!row) return null;

  const fetchedAt = String(row.fetched_at ?? "");
  const age = Date.now() - new Date(fetchedAt).getTime();
  // An upload has no upstream to go stale against; only fetched rows expire.
  if (String(row.route) !== "uploaded" && (!Number.isFinite(age) || age > COMPOSITION_TTL_MS)) {
    return null;
  }

  let constituents: unknown[] = [];
  try {
    const parsed = JSON.parse(String(row.constituents ?? "[]"));
    if (Array.isArray(parsed)) constituents = parsed;
  } catch {
    return null; // a corrupt row is a cache miss, not an error
  }

  return {
    ticker: String(row.ticker),
    fundName: String(row.fund_name ?? ""),
    route: String(row.route),
    source: String(row.source),
    asOf: String(row.as_of),
    constituents,
    coveragePct: row.coverage_pct == null ? null : Number(row.coverage_pct),
    coverageNote: String(row.coverage_note ?? "") || null,
    fetchedAt,
  };
}

export function writeFundComposition(input: {
  ticker: string;
  fundName?: string;
  route: string;
  source: string;
  asOf: string;
  constituents: unknown[];
  coveragePct?: number;
  coverageNote?: string;
  userId?: string;
}): void {
  const db = getDb();
  const ticker = input.ticker.toUpperCase();
  const userId = input.userId ?? "";

  db.prepare(
    `INSERT INTO fund_compositions
       (ticker, user_id, fund_name, route, source, as_of, constituents, constituent_count,
        coverage_pct, coverage_note, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(ticker, user_id) DO UPDATE SET
       fund_name = excluded.fund_name,
       route = excluded.route,
       source = excluded.source,
       as_of = excluded.as_of,
       constituents = excluded.constituents,
       constituent_count = excluded.constituent_count,
       coverage_pct = excluded.coverage_pct,
       coverage_note = excluded.coverage_note,
       fetched_at = excluded.fetched_at`,
  ).run(
    ticker, userId, input.fundName ?? "", input.route, input.source, input.asOf,
    JSON.stringify(input.constituents), input.constituents.length,
    input.coveragePct ?? null, input.coverageNote ?? "", new Date().toISOString(),
  );

  // Resolving clears any standing miss for the same ticker.
  db.prepare("DELETE FROM fund_resolution_misses WHERE ticker = ?").run(ticker);
}

export function deleteFundComposition(ticker: string, userId = ""): number {
  const result = getDb()
    .prepare("DELETE FROM fund_compositions WHERE ticker = ? AND user_id = ?")
    .run(ticker.toUpperCase(), userId) as { changes?: number | bigint };
  return Number(result.changes ?? 0);
}

export function listFundCompositions(userId = ""): Array<{
  ticker: string; fundName: string; route: string; source: string;
  asOf: string; constituentCount: number; fetchedAt: string;
}> {
  const rows = getDb()
    .prepare(
      `SELECT ticker, fund_name, route, source, as_of, constituent_count, fetched_at
       FROM fund_compositions WHERE user_id IN (?, '') ORDER BY ticker`,
    )
    .all(userId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    ticker: String(r.ticker),
    fundName: String(r.fund_name ?? ""),
    route: String(r.route),
    source: String(r.source),
    asOf: String(r.as_of),
    constituentCount: Number(r.constituent_count ?? 0),
    fetchedAt: String(r.fetched_at ?? ""),
  }));
}

/**
 * Which generation of the resolver recorded a miss.
 *
 * Bump this whenever a resolution route is added, so tickers that genuinely
 * could not be resolved before are tried again. Without it a deploy that adds a
 * source is invisible for the life of the miss cache — the ASX issuer route
 * shipped and every Betashares fund stayed unresolved, because they had all
 * been recorded as misses by the resolver that could not read them.
 *
 *   1 — N-PORT, cross-listing, uploads
 *   2 — + Form 13F
 *   3 — + Betashares daily holdings
 *   4 — + IHVV, and IEM pointed at the right US fund
 *   5 — 13F restricted to filers whose business is holding securities
 *   6 — + FMP structured holdings fallback, and IOO added to the feeder map
 *   7 — + AI estimate fallback for funds with no structured source
 *   8 — AI fallback recognises well-known ETF tickers (IHVV, VAS, …) and runs
 *       for cross-listed ETFs; retry funds the bare-ticker AI had missed
 *   9 — AI fallback runs for any holding classified as a fund/ETF (not just by
 *       source), so every fund is looked through, never a plain company
 */
export const FUND_RESOLVER_VERSION = 9;

/** True when this ticker was recently checked, by this resolver, and missed. */
export function isRecentResolutionMiss(ticker: string): boolean {
  const row = getDb()
    .prepare("SELECT checked_at, resolver_version FROM fund_resolution_misses WHERE ticker = ?")
    .get(ticker.toUpperCase()) as { checked_at?: string; resolver_version?: number } | undefined;
  if (!row?.checked_at) return false;
  // An older resolver's verdict says nothing about what this one can do.
  if (Number(row.resolver_version ?? 0) !== FUND_RESOLVER_VERSION) return false;
  const age = Date.now() - new Date(row.checked_at).getTime();
  return Number.isFinite(age) && age < MISS_TTL_MS;
}

export function recordResolutionMiss(ticker: string, reason: string): void {
  getDb()
    .prepare(
      `INSERT INTO fund_resolution_misses (ticker, reason, resolver_version, checked_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(ticker) DO UPDATE SET
         reason = excluded.reason,
         resolver_version = excluded.resolver_version,
         checked_at = excluded.checked_at`,
    )
    .run(ticker.toUpperCase(), reason.slice(0, 200), FUND_RESOLVER_VERSION, new Date().toISOString());
}

// ── What a ticker is ────────────────────────────────────────────────────────

export interface StoredInstrumentKind {
  ticker: string;
  kind: string;
  name: string;
  exchange: string;
  basis: string;
}

/*
 * BHP will still be a company next year, so a settled answer is kept for a
 * quarter. The exception is a ticker that changed hands or was reused, which a
 * quarterly re-check picks up without ever being the slow path.
 */
const INSTRUMENT_KIND_TTL_MS = 90 * 24 * 60 * 60 * 1000;

/** A ticker's kind, or null when nothing fresh is stored. */
export function readInstrumentKind(ticker: string): StoredInstrumentKind | null {
  const row = getDb()
    .prepare("SELECT ticker, kind, name, exchange, basis, checked_at FROM instrument_kinds WHERE ticker = ?")
    .get(ticker.trim().toUpperCase()) as
      | { ticker: string; kind: string; name: string; exchange: string; basis: string; checked_at: string }
      | undefined;
  if (!row?.kind) return null;

  const age = Date.now() - new Date(row.checked_at).getTime();
  if (!Number.isFinite(age) || age >= INSTRUMENT_KIND_TTL_MS) return null;

  return {
    ticker: row.ticker,
    kind: row.kind,
    name: row.name ?? "",
    exchange: row.exchange ?? "",
    basis: row.basis ?? "",
  };
}

// ── OAuth storage ───────────────────────────────────────────────────────────
//
// Credentials are stored hashed and nothing here returns a usable token: the
// caller holds the only copy from the moment it is minted. Expiry is checked on
// read rather than swept, so a stale row can never be honoured even if the
// sweep has not run.

export interface StoredOAuthClient {
  clientId: string;
  clientSecretHash: string;
  clientName: string;
  redirectUris: string;
}

export function writeOAuthClient(entry: StoredOAuthClient): void {
  getDb()
    .prepare(
      `INSERT INTO oauth_clients (client_id, client_secret_hash, client_name, redirect_uris, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(client_id) DO UPDATE SET
         client_secret_hash = excluded.client_secret_hash,
         client_name = excluded.client_name,
         redirect_uris = excluded.redirect_uris`,
    )
    .run(
      entry.clientId,
      entry.clientSecretHash,
      entry.clientName.slice(0, 200),
      entry.redirectUris.slice(0, 4000),
      new Date().toISOString(),
    );
}

export function readOAuthClient(clientId: string): StoredOAuthClient | null {
  const row = getDb()
    .prepare("SELECT client_id, client_secret_hash, client_name, redirect_uris FROM oauth_clients WHERE client_id = ?")
    .get(clientId) as
      | { client_id: string; client_secret_hash: string; client_name: string; redirect_uris: string }
      | undefined;
  if (!row) return null;
  return {
    clientId: row.client_id,
    clientSecretHash: row.client_secret_hash ?? "",
    clientName: row.client_name ?? "",
    redirectUris: row.redirect_uris ?? "[]",
  };
}

export interface StoredOAuthCode {
  codeHash: string;
  clientId: string;
  userId: string;
  redirectUri: string;
  codeChallenge: string;
  scope: string;
  resource: string;
  expiresAt: string;
}

export function writeOAuthCode(entry: StoredOAuthCode): void {
  getDb()
    .prepare(
      `INSERT INTO oauth_codes
         (code_hash, client_id, user_id, redirect_uri, code_challenge, scope, resource, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      entry.codeHash, entry.clientId, entry.userId, entry.redirectUri,
      entry.codeChallenge, entry.scope, entry.resource, entry.expiresAt,
      new Date().toISOString(),
    );
}

/**
 * Read a code and delete it in the same breath.
 *
 * Single use is the point: an authorization code replayed is an account taken
 * over. Deleting before the caller has a chance to fail means a code cannot be
 * redeemed twice even if the exchange throws halfway through.
 */
export function consumeOAuthCode(codeHash: string): StoredOAuthCode | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT code_hash, client_id, user_id, redirect_uri, code_challenge, scope, resource, expires_at
       FROM oauth_codes WHERE code_hash = ?`,
    )
    .get(codeHash) as
      | { code_hash: string; client_id: string; user_id: string; redirect_uri: string;
          code_challenge: string; scope: string; resource: string; expires_at: string }
      | undefined;

  db.prepare("DELETE FROM oauth_codes WHERE code_hash = ?").run(codeHash);
  // Opportunistic: codes are tiny and expire in ten minutes, so there is no
  // reason to keep yesterday's around.
  db.prepare("DELETE FROM oauth_codes WHERE expires_at < ?").run(new Date().toISOString());

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;

  return {
    codeHash: row.code_hash,
    clientId: row.client_id,
    userId: row.user_id,
    redirectUri: row.redirect_uri,
    codeChallenge: row.code_challenge,
    scope: row.scope ?? "",
    resource: row.resource ?? "",
    expiresAt: row.expires_at,
  };
}

export interface StoredOAuthToken {
  tokenHash: string;
  kind: "access" | "refresh";
  clientId: string;
  userId: string;
  scope: string;
  audience: string;
  expiresAt: string;
}

export function writeOAuthToken(entry: StoredOAuthToken): void {
  getDb()
    .prepare(
      `INSERT INTO oauth_tokens (token_hash, kind, client_id, user_id, scope, audience, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(token_hash) DO UPDATE SET
         expires_at = excluded.expires_at`,
    )
    .run(
      entry.tokenHash, entry.kind, entry.clientId, entry.userId,
      entry.scope, entry.audience, entry.expiresAt, new Date().toISOString(),
    );
}

/** A live token of the requested kind, or null — expiry is enforced here. */
export function readOAuthToken(tokenHash: string, kind: "access" | "refresh"): StoredOAuthToken | null {
  const row = getDb()
    .prepare(
      `SELECT token_hash, kind, client_id, user_id, scope, audience, expires_at
       FROM oauth_tokens WHERE token_hash = ? AND kind = ?`,
    )
    .get(tokenHash, kind) as
      | { token_hash: string; kind: string; client_id: string; user_id: string;
          scope: string; audience: string; expires_at: string }
      | undefined;
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;

  return {
    tokenHash: row.token_hash,
    kind: row.kind === "refresh" ? "refresh" : "access",
    clientId: row.client_id,
    userId: row.user_id,
    scope: row.scope ?? "",
    audience: row.audience ?? "",
    expiresAt: row.expires_at,
  };
}

export function revokeOAuthToken(tokenHash: string): void {
  getDb().prepare("DELETE FROM oauth_tokens WHERE token_hash = ?").run(tokenHash);
}

/** Everything a user has granted, for a settings screen and for revoking. */
export function listOAuthGrants(userId: string): Array<{ clientId: string; clientName: string; createdAt: string }> {
  const rows = getDb()
    .prepare(
      `SELECT t.client_id AS client_id, MIN(t.created_at) AS created_at,
              COALESCE(c.client_name, '') AS client_name
       FROM oauth_tokens t
       LEFT JOIN oauth_clients c ON c.client_id = t.client_id
       WHERE t.user_id = ? AND t.kind = 'refresh' AND t.expires_at > ?
       GROUP BY t.client_id`,
    )
    .all(userId, new Date().toISOString()) as
      Array<{ client_id: string; created_at: string; client_name: string }>;
  return rows.map((r) => ({ clientId: r.client_id, clientName: r.client_name, createdAt: r.created_at }));
}

export function revokeOAuthGrant(userId: string, clientId: string): number {
  const result = getDb()
    .prepare("DELETE FROM oauth_tokens WHERE user_id = ? AND client_id = ?")
    .run(userId, clientId) as { changes?: number };
  return Number(result.changes || 0);
}

// ── Security identifiers ────────────────────────────────────────────────────

export interface StoredSecuritySymbol {
  key: string;
  symbol: string;
  market: string;
  name: string;
}

/*
 * A primary listing barely moves, so a hit is kept for a year. A miss is kept
 * for a day: most misses are a rate limit rather than a security with no
 * listing, and remembering one for a year would make a busy minute permanent.
 */
const SECURITY_SYMBOL_TTL_MS = 365 * 24 * 60 * 60 * 1000;
const SECURITY_SYMBOL_MISS_TTL_MS = 24 * 60 * 60 * 1000;

export function readSecuritySymbol(key: string): StoredSecuritySymbol | null {
  const row = getDb()
    .prepare("SELECT id_key, symbol, market, name, checked_at FROM security_symbols WHERE id_key = ?")
    .get(key) as
      | { id_key: string; symbol: string; market: string; name: string; checked_at: string }
      | undefined;
  if (!row) return null;

  const age = Date.now() - new Date(row.checked_at).getTime();
  const ttl = row.symbol ? SECURITY_SYMBOL_TTL_MS : SECURITY_SYMBOL_MISS_TTL_MS;
  if (!Number.isFinite(age) || age >= ttl) return null;

  return {
    key: row.id_key,
    symbol: row.symbol ?? "",
    market: row.market ?? "",
    name: row.name ?? "",
  };
}

export function writeSecuritySymbol(entry: StoredSecuritySymbol): void {
  getDb()
    .prepare(
      `INSERT INTO security_symbols (id_key, symbol, market, name, checked_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id_key) DO UPDATE SET
         symbol = excluded.symbol,
         market = excluded.market,
         name = excluded.name,
         checked_at = excluded.checked_at`,
    )
    .run(
      entry.key.slice(0, 64),
      String(entry.symbol ?? "").slice(0, 32),
      String(entry.market ?? "").slice(0, 16),
      String(entry.name ?? "").slice(0, 200),
      new Date().toISOString(),
    );
}

export function writeInstrumentKind(entry: StoredInstrumentKind): void {
  getDb()
    .prepare(
      `INSERT INTO instrument_kinds (ticker, kind, name, exchange, basis, checked_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(ticker) DO UPDATE SET
         kind = excluded.kind,
         name = excluded.name,
         exchange = excluded.exchange,
         basis = excluded.basis,
         checked_at = excluded.checked_at`,
    )
    .run(
      entry.ticker.trim().toUpperCase(),
      String(entry.kind).slice(0, 32),
      String(entry.name ?? "").slice(0, 200),
      String(entry.exchange ?? "").slice(0, 64),
      String(entry.basis ?? "").slice(0, 200),
      new Date().toISOString(),
    );
}
