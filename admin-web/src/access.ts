export type Account = { role: string; accountStatus: string };
export function allowed(user?: Account | null) {
  return user?.role === "ADMIN" && user.accountStatus === "ACTIVE";
}
