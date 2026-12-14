export type EventStatus = "published" | "draft" | "cancelled" | "completed";
export type ReservationStatus = "pending" | "confirmed" | "rejected";

export interface EventRecord {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string;
  event_date: string;
  end_date: string | null;
  venue_name: string;
  city: string;
  address: string | null;
  price_jod: number;
  capacity: number;
  confirmed_tickets: number;
  pending_tickets: number;
  image_url: string | null;
  highlights: string[];
  status: EventStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReservationRecord {
  id: string;
  reference_code: string;
  event_id: string;
  email: string;
  mobile_phone: string;
  email_verified: boolean;
  full_name: string;
  job_position: string;
  company_name: string;
  quantity: number;
  unit_price_jod: number;
  total_amount_jod: number;
  cliq_alias: string;
  status: ReservationStatus;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  events?: {
    id: string;
    title: string;
    slug: string;
    event_date: string;
    venue_name: string;
    city: string;
    capacity: number;
    confirmed_tickets: number;
  } | null;
}

export interface ReservationReceipt {
  id: string;
  referenceCode: string;
  status: ReservationStatus;
  cliqAlias: string;
  quantity: number;
  unitPriceJod: number;
  totalAmountJod: number;
  fullName: string;
  jobPosition: string;
  companyName: string;
  email: string;
  mobilePhone: string;
  createdAt: string;
  event: {
    id: string;
    title: string;
    eventDate: string;
    venueName: string;
    city: string;
  };
}
