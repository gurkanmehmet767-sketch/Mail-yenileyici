// Email categories and visual properties
export const EMAIL_CATEGORIES = [
  { key: "all", label: "Tümü" },
  { key: "promotion", label: "Promosyon" },
  { key: "social", label: "Sosyal" },
  { key: "subscription", label: "Abonelik" },
  { key: "notification", label: "Bildirim" },
  { key: "old_unread", label: "Eski" },
  { key: "duplicate_sender", label: "Tekrar" },
  { key: "important", label: "Önemli" },
] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  promotion: "Promosyon",
  social: "Sosyal",
  subscription: "Abonelik",
  notification: "Bildirim",
  old_unread: "Eski",
  duplicate_sender: "Tekrar",
  important: "Önemli",
  unknown: "Diğer",
};

export const CATEGORY_COLORS: Record<string, string> = {
  promotion: "#ff922b",
  social: "#339af0",
  subscription: "#cc5de8",
  notification: "#ffd43b",
  old_unread: "#868e96",
  duplicate_sender: "#20c997",
  important: "#6c5ce7",
};

export type CategoryKey = typeof EMAIL_CATEGORIES[number]["key"];
export type EmailCategory = (typeof EMAIL_CATEGORIES)[number];
