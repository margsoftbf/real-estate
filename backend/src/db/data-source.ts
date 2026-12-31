import { DataSource } from 'typeorm';
import { config } from 'dotenv';

config();

const isLocalDatabase = (url?: string): boolean =>
  !!url && (url.includes('localhost') || url.includes('127.0.0.1'));

let dataSource: DataSource;

export const createDataSource = (options: any = undefined): DataSource => {
  if (dataSource) {
    return dataSource;
  }

  dataSource = new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL,
    entities: [`${__dirname}/../**/*.entity{.ts,.js}`],
    migrations: [__dirname + '/migrations/*{.ts,.js}'],
    synchronize: false,
    migrationsRun: false,
    migrationsTableName: 'migrations',
    retryAttempts: 3,
    ssl: isLocalDatabase(process.env.DATABASE_URL)
      ? false
      : { rejectUnauthorized: false },
    migrationsTransactionMode: 'each',
    logging:
      process.env.NODE_ENV === 'development' ? ['query', 'error'] : ['error'],
    ...options,
  });

  return dataSource;
};

export default createDataSource();
