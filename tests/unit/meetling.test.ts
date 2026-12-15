import { describe, expect, it } from "vitest";
import { meetlingRoomName, meetlingRoomUrl } from "@/lib/meetling";

describe("meetlingRoomName", () => {
  it("macht Kleinbuchstaben und Bindestriche", () => {
    expect(meetlingRoomName("  Projekt Start 2027 ")).toBe("projekt-start-2027");
  });
  it("schreibt Umlaute aus und entfernt Akzente", () => {
    expect(meetlingRoomName("Größe Übung Café")).toBe("groesse-uebung-cafe");
  });
  it("entfernt Sonderzeichen und doppelte Bindestriche", () => {
    expect(meetlingRoomName("Team/Test?!  #1")).toBe("team-test-1");
  });
  it("kürzt auf 64 Zeichen ohne Bindestrich am Ende", () => {
    const n = meetlingRoomName("a".repeat(63) + " b");
    expect(n.length).toBeLessThanOrEqual(64);
    expect(n.endsWith("-")).toBe(false);
  });
});

describe("meetlingRoomUrl", () => {
  it("baut den Link", () => {
    expect(meetlingRoomUrl("Beispiel Runde")).toBe("https://app.meetling.de/m/beispiel-runde");
  });
  it("gibt null ohne verwertbaren Namen", () => {
    expect(meetlingRoomUrl(" ?! ")).toBeNull();
  });
});
