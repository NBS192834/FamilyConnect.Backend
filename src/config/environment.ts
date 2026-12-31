import { developmentEnvironment } from './env.dev';
import { stagingEnvironment } from './env.staging';
import { productionEnvironment } from './env.prod';

export type EnvironmentName =
  | 'development'
  | 'staging'
  | 'production';

type EnvironmentVariables = {
  APP_ENV?: string;
  NODE_ENV?: string;
  VERCEL_GIT_COMMIT_REF?: string;
};

export function resolveEnvironmentName(
  variables: EnvironmentVariables = process.env,
): EnvironmentName {
  const branch = variables.VERCEL_GIT_COMMIT_REF?.trim();

  // On Vercel, the Git branch determines the profile.
  if (branch) {
    if (branch === 'master') {
      return 'production';
    }

    if (branch === 'preview') {
      return 'staging';
    }

    return 'development';
  }

  // APP_ENV is used for local environment selection.
  const configuredEnvironment = variables.APP_ENV
    ?.trim()
    .toLowerCase();

  if (configuredEnvironment) {
    if (
      configuredEnvironment === 'development' ||
      configuredEnvironment === 'staging' ||
      configuredEnvironment === 'production'
    ) {
      return configuredEnvironment;
    }

    throw new Error(
      `Unsupported APP_ENV value: ${configuredEnvironment}`,
    );
  }

  // Local fallback.
  if (variables.NODE_ENV === 'production') {
    return 'production';
  }

  if (variables.NODE_ENV === 'staging') {
    return 'staging';
  }

  return 'development';
}

const environmentName = resolveEnvironmentName();

export const environment =
  environmentName === 'production'
    ? productionEnvironment
    : environmentName === 'staging'
      ? stagingEnvironment
      : developmentEnvironment;
