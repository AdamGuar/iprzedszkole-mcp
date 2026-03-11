import { ParseError } from "../shared/errors.js";
import type { Announcement, MealPlanDay, MessageDetail, MessageSummary } from "./models.js";

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object") {
    return {};
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (value === null || value === undefined) {
    return null;
  }
  return String(value);
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) {
    return Number(value);
  }
  return null;
}

function getArray(root: unknown, key: string): unknown[] {
  const rec = asRecord(root);
  const value = rec[key];
  return Array.isArray(value) ? value : [];
}

export function mapAnnouncements(payload: unknown): Announcement[] {
  const list = getArray(asRecord(asRecord(payload).d), "ListK");
  return list.map((item) => {
    const row = asRecord(item);
    return {
      id: asString(row._recordId) ?? "",
      author: asString(row.autor),
      title: asString(row.tytul),
      content: asString(row.tresc),
      eventDate: asString(row.dataWydarzenia ?? row.dzien_data),
      addedAt: asString(row.dataDodania),
    };
  });
}

export function mapMealPlan(payload: unknown): MealPlanDay[] {
  const list = getArray(asRecord(asRecord(payload).d), "ListK");
  return list.map((item) => {
    const row = asRecord(item);
    const mealsRaw = getArray(row, "posilki");
    return {
      date: asString(row.dzien_data),
      weekday: asString(row.dzien_tyg),
      isToday: Boolean(row.dzis),
      isFreeDay: Number(row.wolne ?? 0) !== 0,
      meals: mealsRaw.map((meal) => {
        const m = asRecord(meal);
        return {
          name: asString(m.nazwa),
          description: asString(m.opis),
        };
      }),
    };
  });
}

export function mapMessageList(payload: unknown): MessageSummary[] {
  const list = getArray(asRecord(asRecord(payload).d), "ListData");
  return list
    .map((item) => {
      const row = asRecord(item);
      const id = asNumber(row._recordId);
      return {
        id,
        subject: asString(row.temat),
        sender: asString(row.nadawca),
        sentAt: asString(row.data_wyslania),
        isNew: Boolean(row.nowa),
        hasAttachment: Boolean(row.ma_zalacznik),
        preview: asString(row.tresc),
      };
    })
    .filter((row) => row.id !== null && row.subject !== "_rowCount");
}

export function mapMessageDetail(payload: unknown): MessageDetail {
  const root = asRecord(asRecord(payload).d);
  const rec = asRecord(root.rekord);
  if (Object.keys(rec).length === 0) {
    throw new ParseError("Message detail payload does not contain rekord");
  }

  const attachments = getArray(rec, "zalaczniki").map((item) => {
    const a = asRecord(item);
    return {
      name: asString(a.nazwa) ?? "",
      id: a.id as string | number | null,
    };
  });

  const recipients = getArray(rec, "odbiorcy")
    .map((o) => asString(asRecord(o).nazwa))
    .filter((v): v is string => Boolean(v));

  return {
    id: asNumber(rec.id ?? rec._recordId),
    subject: asString(rec.temat),
    sender: asString(rec.nadawca),
    recipients,
    sentAt: asString(rec.data_wyslania),
    body: asString(rec.tresc),
    attachments,
  };
}
