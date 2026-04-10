// Default mock for $env/dynamic/private in tests.
// Individual test files can override this with vi.doMock.
export const env = {
	DATABASE_URL: 'postgresql://showcal:showcal@localhost:5432/showcal_test'
};
