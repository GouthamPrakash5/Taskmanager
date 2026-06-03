import { config } from '@config/index';

export const awsConfig = {
  region: config.AWS_REGION,
  credentials:
    config.AWS_ACCESS_KEY_ID && config.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: config.AWS_ACCESS_KEY_ID,
          secretAccessKey: config.AWS_SECRET_ACCESS_KEY,
        }
      : undefined,
  s3: {
    bucket: config.AWS_S3_BUCKET ?? '',
    endpoint: config.AWS_S3_ENDPOINT,
  },
};

export const isS3Configured = Boolean(config.AWS_S3_BUCKET && config.AWS_ACCESS_KEY_ID);
