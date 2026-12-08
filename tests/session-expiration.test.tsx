import React, { act } from "react";
import { create, type ReactTestRenderer } from "react-test-renderer";
import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { AppDataProvider, useAppData } from "../providers/AppData";
import { AuthGuard } from "../app/_layout";
import * as storage from "../services/storage";
import { getEventIdByTime } from "../services/isenApi";
import { invalidateDataScope } from "../services/dataScope";
import { restoreWebSession } from "../services/webSession";

const replaceMock = vi.fn();
vi.mock("react-native-safe-area-context", () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("expo-status-bar", () => ({ StatusBar: () => null }));
vi.mock("expo-router", () => ({
  Stack: () => null,
  router: { replace: (...args: unknown[]) => replaceMock(...args), push: vi.fn() },
  usePathname: () => "/notes",
}));

vi.mock("../services/webSession", () => ({
  loginWeb: vi.fn(),
  restoreWebSession: vi.fn(async () => null),
  clearWebSession: vi.fn(async () => {}),
}));

vi.mock("../services/agendaApi", () => ({
  getAgendaFor: vi.fn(async () => []),
}));

vi.mock("../services/configApi", () => ({
  fetchSemesterStructure: vi.fn(async () => []),
  updateStructureConfig: vi.fn(async () => null),
}));

let app: ReturnType<typeof useAppData>;
function Probe() {
  app = useAppData();
  return null;
}

async function mount() {
  let renderer: ReactTestRenderer;
  await act(async () => {
    renderer = create(
      <AppDataProvider>
        <AuthGuard />
        <Probe />
      </AppDataProvider>,
    );
  });
  return renderer!;
}

async function configureUser(user: string, token = "tok") {
  await storage.setId(user);
  await storage.setToken(token);
  await storage.setSelectedYear("ISEN4");
  await storage.setSelectedSemester("S7");
  await storage.setSelectedMajors({ S7: "DEV_LOGICIEL" });
  await storage.setSelectedMajorsUrls({ S7: "https://example.com/S7.json" });
}

beforeEach(async () => {
  localStorage.clear();
  await storage.clearAuth();
  invalidateDataScope();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("clears expired session and redirects to relogin when notes API returns 401 without remembered session", async () => {
  await configureUser("fiction.camille", "expired-tok");
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response("{}", { status: 401 }),
  );

  const renderer = await mount();

  expect(app.user).toBeNull();
  expect(await storage.getToken()).toBeNull();
  expect(app.sessionError).toContain("expir");
  expect(replaceMock).toHaveBeenCalledWith("/");
  await act(async () => renderer.unmount());
});

it("clears expired session and redirects to relogin even when cached notes exist", async () => {
  await configureUser("fiction.camille", "expired-tok");
  await storage.writeCache("notes", "fiction.camille", [
    { code: "cache", name: "Fictif", note: 14, date: "" },
  ]);
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response("{}", { status: 401 }),
  );

  const renderer = await mount();

  expect(app.user).toBeNull();
  expect(app.notes.data).toEqual([]);
  expect(app.sessionError).toContain("expir");
  expect(replaceMock).toHaveBeenCalledWith("/");
  await act(async () => renderer.unmount());
});

it("clears expired session and redirects to relogin when an agenda detail call hits 401 outside AppData", async () => {
  await configureUser("fiction.camille", "valid-then-expired");
  const fetchSpy = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response("[]", { status: 200 })) // initial getNotes succeeds
    .mockResolvedValueOnce(new Response("{}", { status: 401 })); // getEventIdByTime hits 401

  const renderer = await mount();
  expect(app.user).toBe("fiction.camille");
  replaceMock.mockClear();

  await act(async () => {
    await expect(getEventIdByTime(1000, 2000)).rejects.toThrow("Session expirée");
  });

  expect(fetchSpy).toHaveBeenCalledTimes(2);
  expect(app.user).toBeNull();
  expect(app.sessionError).toContain("expir");
  expect(replaceMock).toHaveBeenCalledWith("/");
  await act(async () => renderer.unmount());
});

it("automatically renews token and keeps session active when remember/relogin is enabled", async () => {
  await configureUser("fiction.camille", "old-tok");
  vi.mocked(restoreWebSession).mockResolvedValueOnce({
    username: "fiction.camille",
    token: "fresh-tok",
  });
  const fetchSpy = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response("{}", { status: 401 }))
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify([{ code: "M1", name: "Maths", note: 15, date: "" }]),
        { status: 200 },
      ),
    );

  const renderer = await mount();

  expect(fetchSpy).toHaveBeenCalledTimes(2);
  expect(app.user).toBe("fiction.camille");
  expect(app.notes.data).toHaveLength(1);
  expect(app.notes.data[0].code).toBe("M1");
  expect(app.sessionError).toBeNull();
  expect(replaceMock).not.toHaveBeenCalledWith("/");
  await act(async () => renderer.unmount());
});

it("redirects to relogin on startup when reloading an authenticated route with no active session", async () => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("[]", { status: 200 }));
  const renderer = await mount();

  expect(app.ready).toBe(true);
  expect(app.user).toBeNull();
  expect(replaceMock).toHaveBeenCalledWith("/");
  await act(async () => renderer.unmount());
});

it("restores remembered web session automatically on reload without redirecting to login", async () => {
  vi.mocked(restoreWebSession).mockResolvedValueOnce({
    username: "fiction.camille",
    token: "restored-tok",
  });
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(
      JSON.stringify([{ code: "R1", name: "Algo", note: 16, date: "" }]),
      { status: 200 },
    ),
  );

  const renderer = await mount();

  expect(app.ready).toBe(true);
  expect(app.user).toBe("fiction.camille");
  expect(app.notes.data).toHaveLength(1);
  expect(app.notes.data[0].code).toBe("R1");
  expect(replaceMock).not.toHaveBeenCalledWith("/");
  await act(async () => renderer.unmount());
});

it("allows guest mode (empty string user) without redirecting to login", async () => {
  await storage.setId("");
  const renderer = await mount();

  expect(app.ready).toBe(true);
  expect(app.user).toBe("");
  expect(replaceMock).not.toHaveBeenCalledWith("/");
  await act(async () => renderer.unmount());
});
