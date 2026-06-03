import { test as base } from '@playwright/test';
import { ApiClient, type AuthSession } from '../helpers/api';

type Fixtures = {
  api: ApiClient;
  admin: AuthSession;
};

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(new ApiClient(request));
  },
  admin: [
    async ({ api }, use) => {
      const session = await api.registerAdmin();
      await use(session);
    },
    { scope: 'worker' },
  ],
});

export { expect } from '@playwright/test';
