export type Announcement = {
  id: string;
  author: string | null;
  title: string | null;
  content: string | null;
  eventDate: string | null;
  addedAt: string | null;
};

export type MealPlanDay = {
  date: string | null;
  weekday: string | null;
  isToday: boolean;
  isFreeDay: boolean;
  meals: Array<{ name: string | null; description: string | null }>;
};

export type MessageSummary = {
  id: number | null;
  subject: string | null;
  sender: string | null;
  sentAt: string | null;
  isNew: boolean;
  hasAttachment: boolean;
  preview: string | null;
};

export type MessageDetail = {
  id: number | null;
  subject: string | null;
  sender: string | null;
  recipients: string[];
  sentAt: string | null;
  body: string | null;
  attachments: Array<{ name: string; id?: string | number | null }>;
};
