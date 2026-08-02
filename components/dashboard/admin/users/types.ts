import type { User } from "@/types/models";

export type UserWithFlags = User & {
  hasPermesso104?: boolean;
  hasPaternityLeave?: boolean;
  image?: string | null;
};
