import { describe, expect, it } from "vitest";
import { assertAdmin } from "../src/auth/assertAdmin.js";

describe("assertAdmin", () => {
  it("rechaza llamadas sin sesión", () => {
    expect(() => assertAdmin(undefined)).toThrow(expect.objectContaining({ code: "unauthenticated" }));
  });

  it("rechaza a un ciudadano", () => {
    expect(() => assertAdmin({ uid: "u1", token: {} })).toThrow(
      expect.objectContaining({ code: "permission-denied" }),
    );
  });

  it("rechaza un claim admin que no sea exactamente true", () => {
    expect(() => assertAdmin({ uid: "u1", token: { admin: "true" } })).toThrow(
      expect.objectContaining({ code: "permission-denied" }),
    );
  });

  it("acepta a un administrador y devuelve su uid", () => {
    expect(assertAdmin({ uid: "a1", token: { admin: true } })).toBe("a1");
  });
});
