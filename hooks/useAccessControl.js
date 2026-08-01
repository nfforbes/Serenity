'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@auth0/nextjs-auth0/client';
import { useAppSelector } from '../store/hooks';
import { hasAnyRole, rolesFromAuth0User } from '../lib/roles';

/**
 * Access control rules for different pages
 */
const ACCESS_RULES = {
  BASIC_ACCESS: ['Admin', 'Patient'],
  CONSULTATION_REQUIRED: ['Admin', 'Patient'],
  ADMIN_PORTAL: ['Admin', 'Doctor'],
};

function getSessionRoles(user) {
  return user?.roles || user?.groups || rolesFromAuth0User(user) || [];
}

/**
 * Hook to protect pages with basic access (Admin and Patient)
 */
export function useBasicAccess() {
  const { user, isLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      if (!hasAnyRole(getSessionRoles(user), ACCESS_RULES.BASIC_ACCESS)) {
        router.push('/unauthorized');
      }
    }
  }, [user, isLoading, router]);

  return { user, isLoading };
}

/**
 * Hook to protect pages requiring consultation
 */
export function useConsultationAccess() {
  const { user, isLoading } = useUser();
  const router = useRouter();
  const profileState = useAppSelector((state) => state.profile);

  useEffect(() => {
    if (!isLoading && user) {
      const userGroups = getSessionRoles(user);

      const consultationOccurred =
        profileState.profile?.user_metadata?.consultationOccurred ||
        user.user_metadata?.consultationOccurred ||
        user['https://lukariagroup.com/user_metadata']?.consultationOccurred ||
        false;

      const isAdmin = hasAnyRole(userGroups, ['Admin']);
      const isPatientWithConsultation =
        hasAnyRole(userGroups, ['Patient']) && consultationOccurred;

      if (profileState?.profile && !isAdmin && !isPatientWithConsultation && !consultationOccurred) {
        if (hasAnyRole(userGroups, ['Patient']) && !consultationOccurred) {
          router.push('/consultation-required');
        } else {
          router.push('/unauthorized');
        }
      }
    }
  }, [user, isLoading, profileState.profile, router]);

  return { user, isLoading };
}

/**
 * Hook to protect User Management / admin portal pages
 */
export function useAdminAccess() {
  const { user, isLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      if (!hasAnyRole(getSessionRoles(user), ACCESS_RULES.ADMIN_PORTAL)) {
        router.push('/unauthorized');
      }
    }
  }, [user, isLoading, router]);

  return { user, isLoading };
}

/**
 * Utility function to check if user should see navigation items
 */
export function canAccessPage(user, pageType, profileData = null) {
  if (!user) return false;

  const userGroups = getSessionRoles(user);

  const consultationOccurred =
    profileData?.user_metadata?.consultationOccurred ||
    user.user_metadata?.consultationOccurred ||
    user['https://lukariagroup.com/user_metadata']?.consultationOccurred ||
    false;

  switch (pageType) {
    case 'basic':
      return hasAnyRole(userGroups, ACCESS_RULES.BASIC_ACCESS);

    case 'consultation': {
      const isAdmin = hasAnyRole(userGroups, ['Admin']);
      const isPatientWithConsultation =
        hasAnyRole(userGroups, ['Patient']) && consultationOccurred;
      return isAdmin || isPatientWithConsultation;
    }

    case 'admin':
      return hasAnyRole(userGroups, ACCESS_RULES.ADMIN_PORTAL);

    default:
      return false;
  }
}
