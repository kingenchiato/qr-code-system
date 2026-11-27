export type PayMethod = "card" | "code";
export type PartnerStatus = "active" | "paused";

export type Video = {
  id: string;
  title: string;
  description: string;
  duration: string;
  price: number;
  partnerIds: string[];
  allStores: boolean;
  tone: number;
  published: boolean;
  createdAt: string;
};

export type Partner = {
  id: string;
  code: string;
  name: string;
  area: string;
  category: string;
  intro: string;
  contact: string;
  loginId: string;
  password: string;
  status: PartnerStatus;
  createdAt: string;
};

export type OrderItem = {
  videoId: string;
  title: string;
  price: number;
  downloadedAt: string | null;
};

export type Order = {
  id: string;
  partnerId: string;
  buyerName: string;
  email: string;
  items: OrderItem[];
  amount: number;
  salesFee: number;
  paymentFee: number;
  net: number;
  salesFeeRate: number;
  paymentFeeRate: number;
  payMethod: PayMethod;
  paidAt: string;
  payoutDate: string;
  token: string;
};

export type Session = {
  token: string;
  role: "admin" | "partner";
  partnerId: string | null;
  createdAt: string;
};

export type Settings = {
  salesFeeRate: number;
  paymentFeeRate: number;
  companyName: string;
};

export type DB = {
  schemaVersion: number;
  settings: Settings;
  admin: { loginId: string; password: string; name: string };
  partners: Partner[];
  videos: Video[];
  orders: Order[];
  views: Record<string, Record<string, number>>;
  sessions: Session[];
  counters: { order: number };
};

export type Storefront = {
  code: string;
  name: string;
  area: string;
  category: string;
  intro: string;
  status: PartnerStatus;
  videos: {
    id: string;
    title: string;
    description: string;
    duration: string;
    price: number;
    tone: number;
  }[];
};

export type PayoutRow = {
  partnerId: string;
  partnerName: string;
  payoutDate: string;
  periodLabel: string;
  sales: number;
  salesFee: number;
  paymentFee: number;
  net: number;
  count: number;
  status: "scheduled" | "paid";
  statusLabel: string;
};

export type OrderRow = {
  id: string;
  partnerId: string;
  partnerName: string;
  paidAt: string;
  buyerName: string;
  email: string;
  titles: string;
  amount: number;
  salesFee: number;
  paymentFee: number;
  net: number;
  payoutDate: string;
  statusLabel: string;
  payMethodLabel: string;
};

export type VideoStat = {
  id: string;
  title: string;
  price: number;
  published: boolean;
  allStores: boolean;
  storeNames: string;
  sold: number;
  downloads: number;
  sales: number;
};

export type DayPoint = {
  date: string;
  views: number;
  sales: number;
  downloads: number;
};

export type PartnerDashboard = {
  partner: {
    id: string;
    code: string;
    name: string;
    area: string;
    category: string;
    intro: string;
    contact: string;
    status: PartnerStatus;
  };
  kpi: {
    monthViews: number;
    totalViews: number;
    monthDownloads: number;
    totalDownloads: number;
    monthSales: number;
    totalSales: number;
    nextPayout: {
      date: string;
      amount: number;
      periodLabel: string;
      statusLabel: string;
    } | null;
  };
  series: DayPoint[];
  payouts: PayoutRow[];
  orders: OrderRow[];
  videos: VideoStat[];
  fees: { salesFeeRate: number; paymentFeeRate: number };
};

export type AdminDashboard = {
  companyName: string;
  fees: { salesFeeRate: number; paymentFeeRate: number };
  kpi: {
    monthViews: number;
    totalViews: number;
    monthDownloads: number;
    totalDownloads: number;
    monthSales: number;
    totalSales: number;
    monthFees: number;
    nextPayout: { date: string; amount: number; statusLabel: string } | null;
    activePartners: number;
  };
  series: DayPoint[];
  payouts: PayoutRow[];
  orders: OrderRow[];
  videos: VideoStat[];
  partners: {
    id: string;
    code: string;
    name: string;
    area: string;
    category: string;
    contact: string;
    loginId: string;
    status: PartnerStatus;
    monthSales: number;
    totalSales: number;
    totalViews: number;
  }[];
};
