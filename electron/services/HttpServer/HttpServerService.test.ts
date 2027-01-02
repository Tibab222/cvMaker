import http, { type Server } from 'http';
import type { AddressInfo } from 'net';
import type { BrowserWindow } from 'electron';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { AutofillProfile } from '../../../shared/discovery.types';
import { ApplicationChannel, JobApplicationStatus, type BrowserApplicationDto, type BrowserApplicationResult } from '../../../shared/jobApplications.type';
import { Language } from '../../../shared/profile.interface';
import { HttpServerService, type LocalServerHandlers, type LocalVaultHandlers } from './HttpServerService';

interface HttpResult {
  status: number;
  headers: http.IncomingHttpHeaders;
  raw: string;
  json: Record<string, unknown> | null;
}

const CHROME_ORIGIN = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop';
const FIREFOX_ORIGIN = 'moz-extension://12345678-abcd-ef01-2345-6789abcdef01';
const VALID_UUID = '11111111-2222-3333-4444-555555555555';

const FAKE_PROFILE: AutofillProfile = {
  firstName: 'Ada',
  lastName: 'Horloge',
  fullName: 'Ada Horloge',
  email: 'ada@example.test',
  phone: '000-000-0000',
  linkedin: 'https://linkedin.example.test/in/ada-horloge',
  github: 'https://github.example.test/ada-horloge',
  portfolio: 'https://horloge.example.test',
  location: 'Montreal, QC',
  currentTitle: 'Master Clockmaker',
  currentCompany: 'Atelier Chronos',
};

function request(
  port: number,
  options: {
    method?: string;
    path: string;
    headers?: Record<string, string>;
    body?: string | Buffer;
  }
): Promise<HttpResult> {
  return new Promise((resolve, reject) => {
    const payload = options.body !== undefined
      ? (typeof options.body === 'string' ? Buffer.from(options.body, 'utf-8') : options.body)
      : undefined;

    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        method: options.method ?? 'GET',
        path: options.path,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': String(payload.length) } : {}),
          ...options.headers,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('error', reject);
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf-8');
          let json: Record<string, unknown> | null = null;
          if (raw) {
            try {
              json = JSON.parse(raw) as Record<string, unknown>;
            } catch {
              json = null;
            }
          }
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            raw,
            json,
          });
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

describe('HttpServerService', () => {
  const service = HttpServerService.getInstance();
  let port = 0;
  let profileLoaded = true;
  let profileResult: AutofillProfile | null = FAKE_PROFILE;
  let mainWindow: BrowserWindow | null = null;
  let queueJobMock: Mock<LocalServerHandlers['queueJob']>;
  let vaultFileMock: Mock<LocalVaultHandlers['file']>;
  let recordApplicationMock: Mock<(dto: BrowserApplicationDto) => Promise<BrowserApplicationResult>>;
  let windowSendMock: Mock<(channel: string, ...args: unknown[]) => void>;

  function makeWindow(options: { destroyed?: boolean; minimized?: boolean } = {}): BrowserWindow {
    return {
      isDestroyed: () => options.destroyed ?? false,
      isMinimized: () => options.minimized ?? false,
      restore: vi.fn(),
      focus: vi.fn(),
      webContents: {
        send: windowSendMock,
      },
    } as unknown as BrowserWindow;
  }

  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    profileLoaded = true;
    profileResult = FAKE_PROFILE;
    windowSendMock = vi.fn<(channel: string, ...args: unknown[]) => void>();
    mainWindow = makeWindow();

    queueJobMock = vi.fn<LocalServerHandlers['queueJob']>().mockResolvedValue({ id: 42, score: 88, duplicate: false });
    vaultFileMock = vi.fn<LocalVaultHandlers['file']>().mockReturnValue({
      fileName: 'ada-clockmaker.pdf',
      bytes: Buffer.from('%PDF-1.4 fake clockmaker resume', 'utf-8'),
    });
    recordApplicationMock = vi
      .fn<(dto: BrowserApplicationDto) => Promise<BrowserApplicationResult>>()
      .mockResolvedValue({
      action: 'created',
      application: {
        id: VALID_UUID,
        job_title: 'Clockmaker',
        company_name: 'Atelier Chronos',
        status: JobApplicationStatus.APPLIED,
        keywords: [],
        created_at: '2026-12-01 10:00:00',
        updated_at: '2026-12-01 10:00:00',
      },
    });

    const handlers: LocalServerHandlers = {
      getStatus: () => ({
        app: 'cvmaker',
        profileLoaded,
        profileName: profileLoaded ? 'Ada Horloge' : null,
      }),
      getAutofillProfile: async () => profileResult,
      queueJob: (payload) => queueJobMock(payload),
      vault: {
        list: () => [
          {
            id: VALID_UUID,
            name: 'Clockmaker Resume',
            file_name: 'ada-clockmaker.pdf',
            pages: 1,
            language: Language.ENGLISH,
            has_text: true,
            keywords: ['horology', 'gears'],
          },
        ],
        match: async () => [],
        file: (id) => vaultFileMock(id),
      },
      recordApplication: (dto) => recordApplicationMock(dto),
      openedOffers: () => [],
      answers: {
        capture: (answers) => answers.length,
        match: async () => [],
      },
    };

    Object.assign(service, { PORT: 0 });
    service.init(() => mainWindow, handlers);

    const server = (service as unknown as { server: Server | null }).server;
    if (!server) throw new Error('Expected HttpServerService to create an http.Server');
    if (!server.listening) {
      await new Promise<void>((resolve, reject) => {
        server.once('listening', () => resolve());
        server.once('error', reject);
      });
    }
    port = (server.address() as AddressInfo).port;
    Object.assign(service, { PORT: port });
  });

  afterEach(async () => {
    const server = (service as unknown as { server: Server | null }).server;
    const closed = server?.listening
      ? new Promise<void>((resolve) => server.once('close', () => resolve()))
      : Promise.resolve();
    service.stop();
    await closed;
    vi.restoreAllMocks();
  });

  it('rejects a website origin with 403 and no CORS headers on every route', async () => {
    const routes: Array<{ method: string; path: string; body?: string }> = [
      { method: 'OPTIONS', path: '/api/profile' },
      { method: 'GET', path: '/api/status' },
      { method: 'GET', path: '/api/profile' },
      { method: 'GET', path: '/api/vault' },
      { method: 'POST', path: '/api/vault/match', body: JSON.stringify({ title: 'Clockmaker', description: 'Gears' }) },
      { method: 'GET', path: `/api/vault/file?id=${VALID_UUID}` },
      { method: 'POST', path: '/api/applications', body: JSON.stringify({ company: 'Chronos', title: 'Clockmaker', appliedOn: '2026-12-01' }) },
      { method: 'GET', path: '/api/offers/opened' },
      { method: 'POST', path: '/api/answers/capture', body: JSON.stringify({ answers: [] }) },
      { method: 'POST', path: '/api/answers/match', body: JSON.stringify({ questions: [] }) },
      { method: 'POST', path: '/api/job', body: JSON.stringify({ title: 'Clockmaker', mandate: 'Cut gears' }) },
    ];

    for (const route of routes) {
      const res = await request(port, {
        method: route.method,
        path: route.path,
        headers: { Origin: 'https://example.com' },
        body: route.body,
      });

      expect(res.status, `${route.method} ${route.path}`).toBe(403);
      expect(res.headers['access-control-allow-origin'], `${route.method} ${route.path}`).toBeUndefined();
      expect(res.headers['access-control-allow-methods'], `${route.method} ${route.path}`).toBeUndefined();
      expect(res.json).toEqual({ status: 'error', message: 'Origin not allowed' });
    }
  });

  it('accepts Chrome and Firefox extension origins, including OPTIONS preflight (204)', async () => {
    for (const origin of [CHROME_ORIGIN, FIREFOX_ORIGIN]) {
      const preflight = await request(port, {
        method: 'OPTIONS',
        path: '/api/profile',
        headers: { Origin: origin },
      });

      expect(preflight.status).toBe(204);
      expect(preflight.headers['access-control-allow-origin']).toBe(origin);
      expect(preflight.headers['access-control-allow-headers']).toContain('x-cvmaker-client');

      const profileRes = await request(port, {
        method: 'GET',
        path: '/api/profile',
        headers: { Origin: origin },
      });

      expect(profileRes.status).toBe(200);
      expect(profileRes.headers['access-control-allow-origin']).toBe(origin);
      expect(profileRes.json).toEqual({ status: 'success', profile: FAKE_PROFILE });
    }
  });

  it('returns 403 on /api/profile, /api/vault and /api/applications without an origin unless x-cvmaker-client: extension is sent', async () => {
    const protectedCalls: Array<{ method: string; path: string; body?: string }> = [
      { method: 'GET', path: '/api/profile' },
      { method: 'GET', path: '/api/vault' },
      {
        method: 'POST',
        path: '/api/applications',
        body: JSON.stringify({
          company: 'Atelier Chronos',
          title: 'Clockmaker',
          appliedOn: '2026-12-01',
          channel: ApplicationChannel.COMPANY_SITE,
        }),
      },
    ];

    for (const call of protectedCalls) {
      const withoutHeader = await request(port, {
        method: call.method,
        path: call.path,
        body: call.body,
      });
      expect(withoutHeader.status, `missing header on ${call.path}`).toBe(403);

      const wrongHeader = await request(port, {
        method: call.method,
        path: call.path,
        headers: { 'x-cvmaker-client': 'script' },
        body: call.body,
      });
      expect(wrongHeader.status, `wrong header on ${call.path}`).toBe(403);

      const withExtensionHeader = await request(port, {
        method: call.method,
        path: call.path,
        headers: { 'x-cvmaker-client': 'extension' },
        body: call.body,
      });
      expect(withExtensionHeader.status, `extension header on ${call.path}`).toBe(200);
    }
  });

  it('returns 409 on /api/profile when no profile is open', async () => {
    profileResult = null;

    const res = await request(port, {
      method: 'GET',
      path: '/api/profile',
      headers: { Origin: CHROME_ORIGIN },
    });

    expect(res.status).toBe(409);
    expect(res.json).toEqual({ status: 'error', message: 'Open a profile in CV Maker first' });
  });

  it('validates /api/job: 400 for invalid JSON, 422 without title and description, 503 when window is closed', async () => {
    const badJson = await request(port, {
      method: 'POST',
      path: '/api/job',
      body: '{"title": "Clockmaker"',
    });
    expect(badJson.status).toBe(400);
    expect(badJson.json?.status).toBe('error');

    const missingTitleAndDescription = await request(port, {
      method: 'POST',
      path: '/api/job',
      body: JSON.stringify({ title: '   ', mandate: '   ', company: 'Atelier Chronos' }),
    });
    expect(missingTitleAndDescription.status).toBe(422);

    mainWindow = null;
    const nullWindow = await request(port, {
      method: 'POST',
      path: '/api/job',
      body: JSON.stringify({ title: 'Clockmaker', mandate: 'Cut gears' }),
    });
    expect(nullWindow.status).toBe(503);

    mainWindow = makeWindow({ destroyed: true });
    const destroyedWindow = await request(port, {
      method: 'POST',
      path: '/api/job',
      body: JSON.stringify({ title: 'Clockmaker', mandate: 'Cut gears' }),
    });
    expect(destroyedWindow.status).toBe(503);
  });

  it('queues trimmed offers on /api/job with mode: "queue" and drops non-http(s) links', async () => {
    const unsafeLinkRes = await request(port, {
      method: 'POST',
      path: '/api/job',
      body: JSON.stringify({
        mode: 'queue',
        title: '  Master Clockmaker  ',
        company: '  Atelier Chronos  ',
        salary: '  95k  ',
        url: 'javascript:alert(1)',
        mandate: '  Assemble escapements  ',
        extractedAt: '2026-12-01T10:00:00.000Z',
      }),
    });

    expect(unsafeLinkRes.status).toBe(200);
    expect(queueJobMock).toHaveBeenCalledWith({
      title: 'Master Clockmaker',
      company: 'Atelier Chronos',
      salary: '95k',
      url: '',
      mandate: 'Assemble escapements',
      extractedAt: '2026-12-01T10:00:00.000Z',
    });

    const httpsLinkRes = await request(port, {
      method: 'POST',
      path: '/api/job',
      body: JSON.stringify({
        mode: 'queue',
        title: 'Watchmaker',
        company: 'Atelier Chronos',
        url: '  https://jobs.example.test/watchmaker  ',
        mandate: 'Regulate balance wheels',
        extractedAt: '2026-12-01T10:00:00.000Z',
      }),
    });

    expect(httpsLinkRes.status).toBe(200);
    expect(queueJobMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ url: 'https://jobs.example.test/watchmaker' })
    );
  });

  it('refuses /api/vault/file requests whose id is not a UUID', async () => {
    for (const badId of ['', 'not-a-uuid', '../ada-clockmaker.pdf', '11111111-2222-3333-4444-55555555555g']) {
      const res = await request(port, {
        method: 'GET',
        path: `/api/vault/file?id=${encodeURIComponent(badId)}`,
        headers: { Origin: CHROME_ORIGIN },
      });

      expect(res.status, `id="${badId}"`).toBe(400);
      expect(res.json).toEqual({ status: 'error', message: 'Unknown resume' });
    }
    expect(vaultFileMock).not.toHaveBeenCalled();

    const validRes = await request(port, {
      method: 'GET',
      path: `/api/vault/file?id=${VALID_UUID}`,
      headers: { Origin: CHROME_ORIGIN },
    });
    expect(validRes.status).toBe(200);
    expect(vaultFileMock).toHaveBeenCalledWith(VALID_UUID);
  });

  it('answers 404 on unknown routes', async () => {
    const res = await request(port, {
      method: 'GET',
      path: '/api/does-not-exist',
      headers: { Origin: CHROME_ORIGIN },
    });

    expect(res.status).toBe(404);
    expect(res.json).toEqual({ status: 'error', message: 'Route not found' });
  });

  describe('known bugs', () => {
    it.fails('preserves a multi-byte UTF-8 character split across two chunks on /api/job', async () => {
      const payload = Buffer.from('{"mode":"queue","title":"Développeur"}', 'utf-8');
      const eIndex = payload.indexOf(Buffer.from([0xc3, 0xa9]));
      const firstHalf = payload.subarray(0, eIndex + 1);
      const secondHalf = payload.subarray(eIndex + 1);

      const res = await new Promise<HttpResult>((resolve, reject) => {
        const req = http.request(
          {
            host: '127.0.0.1',
            port,
            method: 'POST',
            path: '/api/job',
            headers: {
              'Content-Type': 'application/json',
              'Content-Length': String(payload.length),
            },
          },
          (incoming) => {
            const chunks: Buffer[] = [];
            incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
            incoming.on('error', reject);
            incoming.on('end', () => {
              const raw = Buffer.concat(chunks).toString('utf-8');
              resolve({
                status: incoming.statusCode ?? 0,
                headers: incoming.headers,
                raw,
                json: JSON.parse(raw) as Record<string, unknown>,
              });
            });
          }
        );

        req.on('error', reject);
        req.setNoDelay(true);
        req.flushHeaders();
        void (async () => {
          req.write(firstHalf);
          await delay(25);
          req.end(secondHalf);
        })();
      });

      expect(res.status).toBe(200);
      expect(queueJobMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Développeur' }));
    });

    // On Windows the server closes the socket before the client finishes uploading >2 MB (ECONNRESET);
    // on Linux CI the full 413 response arrives cleanly, so only expect failure on win32.
    it.runIf(process.platform === 'win32').fails('answers 413 cleanly without resetting the connection when /api/job body exceeds 2 MB', async () => {
      const oversizedBody = JSON.stringify({
        title: 'Clockmaker',
        mandate: 'a'.repeat(3 * 1024 * 1024),
      });

      const res = await fetch(`http://127.0.0.1:${port}/api/job`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: oversizedBody,
      });

      expect(res.status).toBe(413);
      await expect(res.json()).resolves.toEqual({ status: 'error', message: 'Payload too large' });
    });
  });
});
