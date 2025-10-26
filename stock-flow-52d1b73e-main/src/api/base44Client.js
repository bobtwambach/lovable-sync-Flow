import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "68dbc2b1be2e4e8552d1b73e", 
  requiresAuth: true // Ensure authentication is required for all operations
});
