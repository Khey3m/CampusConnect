import test from "node:test";
import assert from "node:assert/strict";
import { allowed } from "../src/access.ts";
test("only active admins", () => {
  for (const role of ["ADMIN", "STUDENT", "OFFICER", ""])
    for (const accountStatus of ["ACTIVE", "SUSPENDED", "DELETED", ""]) {
      assert.equal(
        allowed({ role, accountStatus }),
        role === "ADMIN" && accountStatus === "ACTIVE",
      );
    }
  assert.equal(allowed(), false);
});
