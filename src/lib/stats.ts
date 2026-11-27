import type { AdminDashboard, DB, DayPoint, OrderRow, PartnerDashboard, PayoutRow, Video, VideoStat } from "./types";
import { jstDay, payMethodLabel } from "./format";
import { payoutStatus, periodLabel } from "./money";

function monthOf(today: string) {
  return today.slice(0, 7);
}

function lastDays(today: string, n: number) {
  const [y, m, d] = today.split("-").map(Number);
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() - i);
    days.push(dt.toISOString().slice(0, 10));
  }
  return days;
}

function sumViews(db: DB, partnerId: string, prefix?: string) {
  const bucket = db.views[partnerId] || {};
  return Object.entries(bucket).reduce((sum, [day, n]) => {
    if (prefix && !day.startsWith(prefix)) return sum;
    return sum + n;
  }, 0);
}

function partnerOrders(db: DB, partnerId?: string) {
  return db.orders.filter((o) => !partnerId || o.partnerId === partnerId);
}

function downloadsOf(db: DB, partnerId?: string, prefix?: string) {
  return partnerOrders(db, partnerId).reduce((sum, order) => {
    return (
      sum +
      order.items.filter((item) => {
        if (!item.downloadedAt) return false;
        if (prefix && !item.downloadedAt.startsWith(prefix)) return false;
        return true;
      }).length
    );
  }, 0);
}

function salesOf(db: DB, partnerId?: string, prefix?: string) {
  return partnerOrders(db, partnerId).reduce((sum, order) => {
    if (prefix && !order.paidAt.startsWith(prefix)) return sum;
    return sum + order.amount;
  }, 0);
}

function assigned(video: Video, partnerId: string) {
  return video.allStores || video.partnerIds.includes(partnerId);
}

function storeNames(db: DB, video: Video) {
  if (video.allStores) return "全店";
  const names = db.partners.filter((p) => video.partnerIds.includes(p.id)).map((p) => p.name);
  return names.join("、") || "未設定";
}

export function videoStats(db: DB, partnerId?: string): VideoStat[] {
  const videos = db.videos.filter((v) => !partnerId || assigned(v, partnerId));
  return videos.map((video) => {
    const items = db.orders.flatMap((order) => {
      if (partnerId && order.partnerId !== partnerId) return [];
      return order.items.filter((item) => item.videoId === video.id).map((item) => ({ item, order }));
    });
    return {
      id: video.id,
      title: video.title,
      price: video.price,
      published: video.published,
      allStores: video.allStores,
      storeNames: storeNames(db, video),
      sold: items.length,
      downloads: items.filter(({ item }) => item.downloadedAt).length,
      sales: items.reduce((sum, { item }) => sum + item.price, 0),
    };
  });
}

export function payoutRows(db: DB, today: string, partnerId?: string): PayoutRow[] {
  const map = new Map<string, PayoutRow>();
  for (const order of partnerOrders(db, partnerId)) {
    const partner = db.partners.find((p) => p.id === order.partnerId);
    const key = `${order.partnerId}:${order.payoutDate}`;
    const current = map.get(key) ?? {
      partnerId: order.partnerId,
      partnerName: partner?.name ?? "不明な取引先",
      payoutDate: order.payoutDate,
      periodLabel: periodLabel(order.payoutDate),
      sales: 0,
      salesFee: 0,
      paymentFee: 0,
      net: 0,
      count: 0,
      status: "scheduled" as const,
      statusLabel: "",
    };
    current.sales += order.amount;
    current.salesFee += order.salesFee;
    current.paymentFee += order.paymentFee;
    current.net += order.net;
    current.count += 1;
    map.set(key, current);
  }
  return [...map.values()]
    .map((row) => ({ ...row, ...payoutStatus(row.payoutDate, today) }))
    .sort((a, b) => a.payoutDate.localeCompare(b.payoutDate) || a.partnerName.localeCompare(b.partnerName, "ja"));
}

function nextPayout(rows: PayoutRow[]) {
  return rows.find((row) => row.status === "scheduled") ?? null;
}

export function orderRows(db: DB, partnerId?: string): OrderRow[] {
  const today = jstDay();
  return partnerOrders(db, partnerId)
    .slice()
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
    .map((order) => {
      const partner = db.partners.find((p) => p.id === order.partnerId);
      return {
        id: order.id,
        partnerId: order.partnerId,
        partnerName: partner?.name ?? "",
        paidAt: order.paidAt,
        buyerName: order.buyerName,
        email: order.email,
        titles: order.items.map((item) => item.title).join("、"),
        amount: order.amount,
        salesFee: order.salesFee,
        paymentFee: order.paymentFee,
        net: order.net,
        payoutDate: order.payoutDate,
        statusLabel: payoutStatus(order.payoutDate, today).statusLabel,
        payMethodLabel: payMethodLabel(order.payMethod),
      };
    });
}

function seriesFor(db: DB, today: string, partnerId?: string): DayPoint[] {
  return lastDays(today, 14).map((date) => {
    const orders = partnerOrders(db, partnerId).filter((order) => order.paidAt.startsWith(date));
    const views = (partnerId ? [partnerId] : db.partners.map((p) => p.id)).reduce((sum, id) => sum + (db.views[id]?.[date] || 0), 0);
    const downloads = partnerOrders(db, partnerId).reduce(
      (sum, order) => sum + order.items.filter((item) => item.downloadedAt?.startsWith(date)).length,
      0,
    );
    return {
      date,
      views,
      sales: orders.reduce((sum, order) => sum + order.amount, 0),
      downloads,
    };
  });
}

export function partnerDashboard(db: DB, partnerId: string, today = jstDay()): PartnerDashboard | null {
  const partner = db.partners.find((p) => p.id === partnerId);
  if (!partner) return null;
  const ym = monthOf(today);
  const payouts = payoutRows(db, today, partnerId);
  const upcoming = nextPayout(payouts);
  return {
    partner: {
      id: partner.id,
      code: partner.code,
      name: partner.name,
      area: partner.area,
      category: partner.category,
      intro: partner.intro,
      contact: partner.contact,
      status: partner.status,
    },
    kpi: {
      monthViews: sumViews(db, partnerId, ym),
      totalViews: sumViews(db, partnerId),
      monthDownloads: downloadsOf(db, partnerId, ym),
      totalDownloads: downloadsOf(db, partnerId),
      monthSales: salesOf(db, partnerId, ym),
      totalSales: salesOf(db, partnerId),
      nextPayout: upcoming
        ? {
            date: upcoming.payoutDate,
            amount: upcoming.net,
            periodLabel: upcoming.periodLabel,
            statusLabel: upcoming.statusLabel,
          }
        : null,
    },
    series: seriesFor(db, today, partnerId),
    payouts,
    orders: orderRows(db, partnerId).slice(0, 30),
    videos: videoStats(db, partnerId),
    fees: { salesFeeRate: db.settings.salesFeeRate, paymentFeeRate: db.settings.paymentFeeRate },
  };
}

export function adminDashboard(db: DB, today = jstDay()): AdminDashboard {
  const ym = monthOf(today);
  const payouts = payoutRows(db, today);
  const upcomingDate = payouts.find((row) => row.status === "scheduled")?.payoutDate;
  const nextRows = upcomingDate ? payouts.filter((row) => row.payoutDate === upcomingDate) : [];
  const monthFees = partnerOrders(db).reduce((sum, order) => {
    if (!order.paidAt.startsWith(ym)) return sum;
    return sum + order.salesFee + order.paymentFee;
  }, 0);
  return {
    companyName: db.settings.companyName,
    fees: { salesFeeRate: db.settings.salesFeeRate, paymentFeeRate: db.settings.paymentFeeRate },
    kpi: {
      monthViews: db.partners.reduce((sum, p) => sum + sumViews(db, p.id, ym), 0),
      totalViews: db.partners.reduce((sum, p) => sum + sumViews(db, p.id), 0),
      monthDownloads: downloadsOf(db, undefined, ym),
      totalDownloads: downloadsOf(db),
      monthSales: salesOf(db, undefined, ym),
      totalSales: salesOf(db),
      monthFees,
      nextPayout: upcomingDate
        ? {
            date: upcomingDate,
            amount: nextRows.reduce((sum, row) => sum + row.net, 0),
            statusLabel: payoutStatus(upcomingDate, today).statusLabel,
          }
        : null,
      activePartners: db.partners.filter((p) => p.status === "active").length,
    },
    series: seriesFor(db, today),
    payouts,
    orders: orderRows(db).slice(0, 30),
    videos: videoStats(db),
    partners: db.partners.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      area: p.area,
      category: p.category,
      contact: p.contact,
      loginId: p.loginId,
      status: p.status,
      monthSales: salesOf(db, p.id, ym),
      totalSales: salesOf(db, p.id),
      totalViews: sumViews(db, p.id),
    })),
  };
}

export function storefrontFor(db: DB, code: string) {
  const partner = db.partners.find((p) => p.code === code);
  if (!partner) return null;
  const videos = db.videos
    .filter((video) => video.published && (video.allStores || video.partnerIds.includes(partner.id)))
    .map((video) => ({
      id: video.id,
      title: video.title,
      description: video.description,
      duration: video.duration,
      price: video.price,
      tone: video.tone,
    }));
  return {
    code: partner.code,
    name: partner.name,
    area: partner.area,
    category: partner.category,
    intro: partner.intro,
    status: partner.status,
    videos,
  };
}
