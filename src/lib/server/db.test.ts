import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Note: we use vi.doMock (not hoisted vi.mock) throughout because each test
// needs a different env value and must re-import the module fresh.

const originalNodeEnv = process.env.NODE_ENV;

describe('createPrismaClient (database safety guards)', () => {
	beforeEach(() => {
		// Clear the module registry so db.ts re-executes on each dynamic import.
		vi.resetModules();

		// Clear the globalThis singleton cache that db.ts uses to avoid creating
		// multiple PrismaClient instances across hot reloads.
		delete (globalThis as Record<string, unknown>).prisma;

		// Stub out the heavy Prisma dependencies so no real connection is attempted.
		// Must use class syntax because db.ts calls these with `new`.
		vi.doMock('@prisma/adapter-pg', () => ({
			PrismaPg: class MockPrismaPg {
				constructor(_opts: unknown) {}
			}
		}));
		vi.doMock('$lib/generated/prisma/client', () => ({
			PrismaClient: class MockPrismaClient {
				constructor(_opts: unknown) {}
			}
		}));
	});

	afterEach(() => {
		process.env.NODE_ENV = originalNodeEnv;
		delete (globalThis as Record<string, unknown>).prisma;
	});

	it('throws when DATABASE_URL is not set', async () => {
		vi.doMock('$env/dynamic/private', () => ({ env: {} }));
		await expect(import('./db')).rejects.toThrow('DATABASE_URL is not set');
	});

	it('throws in non-production when DATABASE_URL points to a remote host', async () => {
		process.env.NODE_ENV = 'development';
		vi.doMock('$env/dynamic/private', () => ({
			env: { DATABASE_URL: 'postgresql://user:pass@prod.example.com/mydb' }
		}));
		await expect(import('./db')).rejects.toThrow(
			'Refusing to run dev against non-local DATABASE_URL'
		);
	});

	it('succeeds in non-production when DATABASE_URL uses localhost', async () => {
		process.env.NODE_ENV = 'development';
		vi.doMock('$env/dynamic/private', () => ({
			env: { DATABASE_URL: 'postgresql://showcal:showcal@localhost:5432/showcal_dev' }
		}));
		const mod = await import('./db');
		expect(mod.prisma).toBeDefined();
	});

	it('accepts 127.0.0.1 as a valid local address in non-production', async () => {
		process.env.NODE_ENV = 'development';
		vi.doMock('$env/dynamic/private', () => ({
			env: { DATABASE_URL: 'postgresql://showcal:showcal@127.0.0.1:5432/showcal_dev' }
		}));
		const mod = await import('./db');
		expect(mod.prisma).toBeDefined();
	});

	it('succeeds in production with a remote DATABASE_URL', async () => {
		process.env.NODE_ENV = 'production';
		vi.doMock('$env/dynamic/private', () => ({
			env: { DATABASE_URL: 'postgresql://user:pass@prod.example.com/mydb' }
		}));
		const mod = await import('./db');
		expect(mod.prisma).toBeDefined();
	});
});
