import { developmentEnvironment } from './env.dev';
import { productionEnvironment } from './env.prod';

export const environment =
  process.env.NODE_ENV === 'production'
    ? productionEnvironment
    : developmentEnvironment;
