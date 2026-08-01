import { handleAuth, handleLogin, handleCallback, handleLogout } from '@auth0/nextjs-auth0';
import { upsertUserOnLogin } from '../../../../lib/users';
import { normalizeRoles } from '../../../../lib/roles';

const auth0Handler = handleAuth({
  login: handleLogin({
    returnTo: '/dashboard',
    authorizationParams: {
      scope: 'openid profile email',
    },
  }),
  callback: handleCallback({
    afterCallback: async (req, session) => {
      console.log('🔐 Auth Callback - Processing session');

      if (session?.user) {
        console.log('📋 Session user:', {
          sub: session.user.sub,
          email: session.user.email,
          name: session.user.name,
        });

        // Seed groups from Auth0 claims before Mongo upsert (used on first login)
        if (session.user['https://lukariagroup.com/roles']) {
          session.user.groups = session.user['https://lukariagroup.com/roles'];
        }

        if (session.user['https://lukariagroup.com/user_metadata']) {
          session.user.user_metadata = session.user['https://lukariagroup.com/user_metadata'];
        }

        if (session.user['https://lukariagroup.com/app_metadata']) {
          session.user.app_metadata = session.user['https://lukariagroup.com/app_metadata'];
        }

        // Persist user in Mongo; Mongo roles become session source of truth
        try {
          const mongoUser = await upsertUserOnLogin(session.user);
          const roles = normalizeRoles(mongoUser?.roles);
          session.user.groups = roles;
          session.user.roles = roles;
          console.log('✅ Mongo user synced; roles:', roles);
        } catch (err) {
          console.error('❌ Failed to sync user to Mongo:', err);
          // Fall back to Auth0 claim roles so login still succeeds
          if (!session.user.groups) {
            session.user.groups = session.user['https://lukariagroup.com/roles'] || ['Patient'];
          }
        }
      }

      return session;
    },
  }),
  logout: handleLogout({
    returnTo: process.env.AUTH0_BASE_URL,
  }),
});

export async function GET(request, context) {
  const params = await context.params;
  const newContext = { ...context, params };
  return auth0Handler(request, newContext);
}

export async function POST(request, context) {
  const params = await context.params;
  const newContext = { ...context, params };
  return auth0Handler(request, newContext);
}
