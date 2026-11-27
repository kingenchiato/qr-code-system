import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import type { DB, Order, Partner, PartnerStatus, Session, Settings, Video } from "./types";
import { payoutDateFor, quote } from "./money";

const FILE = path.join(process.cwd(), "data", "db.json");
const SCHEMA = 1;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hex(rand: () => number, n = 16) {
  let s = "";
  for (let i = 0; i < n; i++) s += Math.floor(rand() * 16).toString(16);
  return s;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function eachDay(from: string, to: string, fn: (day: string) => void) {
  let [y, m, d] = from.split("-").map(Number);
  while (true) {
    const day = `${y}-${pad(m)}-${pad(d)}`;
    fn(day);
    if (day === to) break;
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + 1);
    y = dt.getUTCFullYear();
    m = dt.getUTCMonth() + 1;
    d = dt.getUTCDate();
  }
}

function seed(): DB {
  const rand = mulberry32(20261126);
  const partners: Partner[] = [
    {
      id: "p_sakura",
      code: "kyoto-sakura",
      name: "茶寮 桜庵",
      area: "京都市東山区",
      category: "茶房",
      intro: "お茶と菓子の店です。店主が作った短い映像を置いています。",
      contact: "青木",
      loginId: "sakura",
      password: "sakura1234",
      status: "active",
      createdAt: "2026-08-01T10:00:00+09:00",
    },
    {
      id: "p_naniwa",
      code: "osaka-naniwa",
      name: "道具屋 浪花",
      area: "大阪市北区中崎町",
      category: "雑貨",
      intro: "日用品と手道具の店です。作り手の話を映像にしました。",
      contact: "西田",
      loginId: "naniwa",
      password: "naniwa1234",
      status: "active",
      createdAt: "2026-08-12T10:00:00+09:00",
    },
    {
      id: "p_haku",
      code: "kanazawa-haku",
      name: "金箔工房 箔音",
      area: "金沢市主計町",
      category: "工芸",
      intro: "金箔の工房です。貼る手元と、町の朝を収めています。",
      contact: "中村",
      loginId: "hakune",
      password: "hakune1234",
      status: "active",
      createdAt: "2026-09-02T10:00:00+09:00",
    },
  ];

  const videos: Video[] = [
    {
      id: "v-tate",
      title: "一服の点て方",
      description: "茶碗を温め、お茶をすくい、点てるまでを手元だけで見せます。初めての方でも、順番がわかるように作りました。",
      duration: "4:20",
      price: 800,
      partnerIds: ["p_sakura"],
      allStores: false,
      tone: 1,
      published: true,
      createdAt: "2026-08-01T10:00:00+09:00",
    },
    {
      id: "v-shitsu",
      title: "茶室に入る前に",
      description: "扉の前でとまどう方へ。靴、礼、座る位置までを短くまとめています。",
      duration: "3:05",
      price: 500,
      partnerIds: ["p_sakura"],
      allStores: false,
      tone: 4,
      published: true,
      createdAt: "2026-08-01T10:00:00+09:00",
    },
    {
      id: "v-higashi",
      title: "東山を歩く朝",
      description: "店を出たところから、静かな路地を歩くだけの映像です。旅の思い出に残しておけます。",
      duration: "8:40",
      price: 1200,
      partnerIds: ["p_sakura"],
      allStores: false,
      tone: 0,
      published: true,
      createdAt: "2026-08-01T10:00:00+09:00",
    },
    {
      id: "v-nakazaki",
      title: "中崎町の道具めぐり",
      description: "店の棚にある道具を、一つずつ手に取って紹介しています。",
      duration: "6:15",
      price: 980,
      partnerIds: ["p_naniwa"],
      allStores: false,
      tone: 3,
      published: true,
      createdAt: "2026-08-12T10:00:00+09:00",
    },
    {
      id: "v-yoru",
      title: "夜の一品",
      description: "仕込みのあとに食べる、店のまかないを撮った短い映像です。",
      duration: "7:02",
      price: 1100,
      partnerIds: ["p_naniwa"],
      allStores: false,
      tone: 1,
      published: true,
      createdAt: "2026-08-12T10:00:00+09:00",
    },
    {
      id: "v-dougu",
      title: "手に取る道具の話",
      description: "なぜこの形なのかを、店主がいつもの口調で話しています。",
      duration: "5:10",
      price: 860,
      partnerIds: ["p_naniwa"],
      allStores: false,
      tone: 4,
      published: true,
      createdAt: "2026-08-12T10:00:00+09:00",
    },
    {
      id: "v-haku",
      title: "金箔を貼る手元",
      description: "箔がのる瞬間だけを、近くから撮っています。説明は少なめです。",
      duration: "5:48",
      price: 1500,
      partnerIds: ["p_haku"],
      allStores: false,
      tone: 3,
      published: true,
      createdAt: "2026-09-02T10:00:00+09:00",
    },
    {
      id: "v-kazue",
      title: "主計町の静かな朝",
      description: "工房の鍵を開けるところから、湯が沸くまで。町の音が入っています。",
      duration: "4:55",
      price: 700,
      partnerIds: ["p_haku"],
      allStores: false,
      tone: 2,
      published: true,
      createdAt: "2026-09-02T10:00:00+09:00",
    },
    {
      id: "v-koto",
      title: "職人の言葉",
      description: "仕事を継いだ理由を、作りながら話してもらった記録です。",
      duration: "9:10",
      price: 1800,
      partnerIds: ["p_haku"],
      allStores: false,
      tone: 0,
      published: true,
      createdAt: "2026-09-02T10:00:00+09:00",
    },
    {
      id: "v-manner",
      title: "はじめての店内",
      description: "写真を撮る前に一声かける、袋の持ち方。どの店でも共通の、小さな作法です。",
      duration: "3:40",
      price: 600,
      partnerIds: [],
      allStores: true,
      tone: 2,
      published: true,
      createdAt: "2026-08-01T10:00:00+09:00",
    },
  ];

  const buyers: [string, string][] = [
    ["佐藤 美咲", "sato@example.com"],
    ["鈴木 蓮", "suzuki@example.com"],
    ["Emily Parker", "emily@example.com"],
    ["陳 美玲", "chen@example.com"],
    ["高橋 葵", "takahashi@example.com"],
    ["김민준", "kim@example.com"],
    ["伊藤 直", "ito@example.com"],
    ["Sophie Martin", "sophie@example.com"],
    ["田中 結衣", "tanaka@example.com"],
    ["山本 航", "yamamoto@example.com"],
  ];

  const salesFeeRate = 0.3;
  const paymentFeeRate = 0.036;
  const orders: Order[] = [];
  const views: Record<string, Record<string, number>> = {};
  for (const p of partners) views[p.id] = {};
  let seq = 100;

  const catalog = (partnerId: string) =>
    videos.filter((v) => v.published && (v.allStores || v.partnerIds.includes(partnerId)));

  eachDay("2026-09-01", "2026-11-26", (day) => {
    const dow = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)))).getUTCDay();
    const weekend = dow === 0 || dow === 6 ? 1.28 : 1;
    for (const p of partners) {
      const base = p.id === "p_sakura" ? 68 : p.id === "p_naniwa" ? 51 : 36;
      const noise = 0.72 + rand() * 0.5;
      views[p.id][day] = Math.max(8, Math.round(base * weekend * noise));
      let n = Math.floor(rand() * (p.id === "p_sakura" ? 4 : 3));
      if (rand() < 0.22) n = 0;
      const list = catalog(p.id);
      for (let i = 0; i < n; i++) {
        const first = list[Math.floor(rand() * list.length)];
        const picked = [first];
        if (rand() < 0.34) {
          const second = list[Math.floor(rand() * list.length)];
          if (second.id !== first.id) picked.push(second);
        }
        const amount = picked.reduce((s, v) => s + v.price, 0);
        const fees = quote(amount, salesFeeRate, paymentFeeRate);
        const buyer = buyers[Math.floor(rand() * buyers.length)];
        const hh = 10 + Math.floor(rand() * 9);
        const mm = Math.floor(rand() * 60);
        const paidAt = `${day}T${pad(hh)}:${pad(mm)}:00+09:00`;
        seq += 1;
        orders.push({
          id: `YB${day.replaceAll("-", "")}-${String(seq).padStart(4, "0")}`,
          partnerId: p.id,
          buyerName: buyer[0],
          email: buyer[1],
          items: picked.map((v) => ({
            videoId: v.id,
            title: v.title,
            price: v.price,
            downloadedAt: rand() < 0.86 ? paidAt : null,
          })),
          amount,
          salesFee: fees.salesFee,
          paymentFee: fees.paymentFee,
          net: fees.net,
          salesFeeRate,
          paymentFeeRate,
          payMethod: rand() < 0.72 ? "card" : "code",
          paidAt,
          payoutDate: payoutDateFor(paidAt),
          token: hex(rand, 24),
        });
      }
    }
  });

  return {
    schemaVersion: SCHEMA,
    settings: { salesFeeRate, paymentFeeRate, companyName: "株式会社結映" },
    admin: { loginId: "admin", password: "admin1234", name: "結映 運営" },
    partners,
    videos,
    orders,
    views,
    sessions: [],
    counters: { order: seq },
  };
}

function persistFile(db: DB) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db));
}

function readFileDB(): DB {
  if (!fs.existsSync(FILE)) {
    const db = seed();
    persistFile(db);
    return db;
  }
  const db = JSON.parse(fs.readFileSync(FILE, "utf8")) as DB;
  if (db.schemaVersion !== SCHEMA) {
    const fresh = seed();
    persistFile(fresh);
    return fresh;
  }
  return db;
}

type Delta = {
  orders: Order[];
  itemPatches: { id: string; items: Order["items"] }[];
  views: Record<string, Record<string, number>>;
  sessions: Session[];
  settings: Settings | null;
  partners: Partner[];
  videos: Video[];
  partnerStatus: Record<string, PartnerStatus>;
  videoPublished: Record<string, boolean>;
  counter: number | null;
};

const EMPTY_DELTA: Delta = {
  orders: [],
  itemPatches: [],
  views: {},
  sessions: [],
  settings: null,
  partners: [],
  videos: [],
  partnerStatus: {},
  videoPublished: {},
  counter: null,
};

let cachedBase: DB | null = null;

function baseDB() {
  if (!cachedBase) cachedBase = seed();
  return cachedBase;
}

function applyDelta(base: DB, delta: Delta): DB {
  const db = structuredClone(base);
  if (delta.settings) db.settings = delta.settings;
  db.partners.push(...delta.partners);
  for (const [id, status] of Object.entries(delta.partnerStatus)) {
    const partner = db.partners.find((item) => item.id === id);
    if (partner) partner.status = status;
  }
  db.videos.push(...delta.videos);
  for (const [id, published] of Object.entries(delta.videoPublished)) {
    const video = db.videos.find((item) => item.id === id);
    if (video) video.published = published;
  }
  db.orders.push(...delta.orders);
  for (const patch of delta.itemPatches) {
    const order = db.orders.find((item) => item.id === patch.id);
    if (order) order.items = patch.items;
  }
  for (const [partnerId, days] of Object.entries(delta.views)) {
    db.views[partnerId] = { ...(db.views[partnerId] || {}), ...days };
  }
  db.sessions = delta.sessions;
  if (delta.counter != null) db.counters.order = delta.counter;
  return db;
}

function extractDelta(base: DB, db: DB): Delta {
  const baseOrderIds = new Set(base.orders.map((order) => order.id));
  const basePartnerIds = new Set(base.partners.map((partner) => partner.id));
  const baseVideoIds = new Set(base.videos.map((video) => video.id));
  const views: Delta["views"] = {};
  for (const [partnerId, days] of Object.entries(db.views)) {
    for (const [day, count] of Object.entries(days)) {
      if ((base.views[partnerId]?.[day] || 0) === count) continue;
      views[partnerId] = views[partnerId] || {};
      views[partnerId][day] = count;
    }
  }
  const partnerStatus: Delta["partnerStatus"] = {};
  for (const partner of db.partners) {
    const original = base.partners.find((item) => item.id === partner.id);
    if (original && original.status !== partner.status) partnerStatus[partner.id] = partner.status;
  }
  const videoPublished: Delta["videoPublished"] = {};
  for (const video of db.videos) {
    const original = base.videos.find((item) => item.id === video.id);
    if (original && original.published !== video.published) videoPublished[video.id] = video.published;
  }
  return {
    orders: db.orders.filter((order) => !baseOrderIds.has(order.id)),
    itemPatches: db.orders
      .filter((order) => {
        if (!baseOrderIds.has(order.id)) return false;
        const original = base.orders.find((item) => item.id === order.id);
        return JSON.stringify(original?.items) !== JSON.stringify(order.items);
      })
      .map((order) => ({ id: order.id, items: order.items })),
    views,
    sessions: db.sessions.slice(-12),
    settings: JSON.stringify(base.settings) === JSON.stringify(db.settings) ? null : db.settings,
    partners: db.partners.filter((partner) => !basePartnerIds.has(partner.id)),
    videos: db.videos.filter((video) => !baseVideoIds.has(video.id)),
    partnerStatus,
    videoPublished,
    counter: db.counters.order === base.counters.order ? null : db.counters.order,
  };
}

function deltaIsEmpty(delta: Delta) {
  return (
    delta.orders.length === 0 &&
    delta.itemPatches.length === 0 &&
    delta.sessions.length === 0 &&
    delta.partners.length === 0 &&
    delta.videos.length === 0 &&
    delta.settings == null &&
    delta.counter == null &&
    Object.keys(delta.views).length === 0 &&
    Object.keys(delta.partnerStatus).length === 0 &&
    Object.keys(delta.videoPublished).length === 0
  );
}

const COOKIE = "yuibae_delta";

async function readCookieDB() {
  const base = baseDB();
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return structuredClone(base);
  try {
    const delta = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Delta;
    return applyDelta(base, delta);
  } catch {
    return structuredClone(base);
  }
}

async function writeCookieDB(db: DB) {
  const delta = extractDelta(baseDB(), db);
  const jar = await cookies();
  if (deltaIsEmpty(delta)) {
    jar.delete(COOKIE);
    return;
  }
  while (delta.orders.length > 1) {
    const encoded = Buffer.from(JSON.stringify(delta)).toString("base64url");
    if (encoded.length <= 3500) break;
    delta.orders.shift();
  }
  jar.set(COOKIE, Buffer.from(JSON.stringify(delta)).toString("base64url"), {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

function useSharedFile() {
  return process.env.VERCEL !== "1";
}

export async function readDB(): Promise<DB> {
  if (useSharedFile()) return readFileDB();
  return readCookieDB();
}

type GlobalWrite = { __yuibaeWrite?: Promise<void> };

export function updateDB<T>(fn: (db: DB) => T): Promise<T> {
  if (!useSharedFile()) {
    return readDB().then(async (db) => {
      const result = fn(db);
      await writeCookieDB(db);
      return result;
    });
  }
  const g = globalThis as typeof globalThis & GlobalWrite;
  const prev = g.__yuibaeWrite ?? Promise.resolve();
  let result!: T;
  const run = prev.then(async () => {
    const db = await readDB();
    result = fn(db);
    persistFile(db);
  });
  g.__yuibaeWrite = run.then(
    () => undefined,
    () => undefined,
  );
  return run.then(() => result);
}

export function videoVisible(video: Video, partnerId: string) {
  return video.published && (video.allStores || video.partnerIds.includes(partnerId));
}
