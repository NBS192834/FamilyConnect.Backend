import { resolveEnvironmentName } from './environment';

describe('resolveEnvironmentName', () => {
  it('should select production for master', () => {
    expect(
      resolveEnvironmentName({
        VERCEL_GIT_COMMIT_REF: 'master',
      }),
    ).toBe('production');
  });

  it('should select staging for preview', () => {
    expect(
      resolveEnvironmentName({
        VERCEL_GIT_COMMIT_REF: 'preview',
      }),
    ).toBe('staging');
  });

  it('should select development for feature branches', () => {
    expect(
      resolveEnvironmentName({
        VERCEL_GIT_COMMIT_REF: 'feature/example',
      }),
    ).toBe('development');
  });

  it('should prioritize the Vercel Git branch over APP_ENV', () => {
    expect(
      resolveEnvironmentName({
        VERCEL_GIT_COMMIT_REF: 'feature/example',
        APP_ENV: 'staging',
      }),
    ).toBe('development');
  });

  it('should support APP_ENV for local testing', () => {
    expect(
      resolveEnvironmentName({
        APP_ENV: 'staging',
      }),
    ).toBe('staging');
  });

  it('should fall back to NODE_ENV', () => {
    expect(
      resolveEnvironmentName({
        NODE_ENV: 'production',
      }),
    ).toBe('production');
  });

  it('should default to development', () => {
    expect(resolveEnvironmentName({})).toBe('development');
  });

  it('should reject unsupported APP_ENV values', () => {
    expect(() =>
      resolveEnvironmentName({
        APP_ENV: 'invalid',
      }),
    ).toThrow('Unsupported APP_ENV value: invalid');
  });
});
