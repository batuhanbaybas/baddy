import { describe, expect, it } from "vitest";
import { ServerTransport } from "./transport";

describe("ServerTransport", () => {
  it("replays what the server said before anyone subscribed, once", () => {
    const transport = new ServerTransport();
    transport.receive("one");
    transport.receive("two");
    const seen: string[] = [];
    transport.subscribe((message) => {
      seen.push(message);
    });
    transport.receive("three");
    expect(seen).toEqual(["one", "two", "three"]);
    const later: string[] = [];
    transport.subscribe((message) => {
      later.push(message);
    });
    expect(later).toEqual([]);
  });

  it("stops delivering to a handler that unsubscribed", () => {
    const transport = new ServerTransport();
    const seen: string[] = [];
    const handler = (message: string) => {
      seen.push(message);
    };
    transport.subscribe(handler);
    transport.unsubscribe(handler);
    transport.receive("lost");
    expect(seen).toEqual([]);
  });

  it("refuses to send before the server has started", () => {
    const transport = new ServerTransport();
    expect(() => {
      transport.send("{}");
    }).toThrow("not started");
  });
});
