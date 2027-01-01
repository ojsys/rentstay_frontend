import { useQuery } from '@tanstack/react-query';
import { experiencesAPI } from '../services/api';
import useAuthStore from '../store/authStore';

/**
 * Whether Experiences is open to this viewer, plus the category list.
 * Staff always see it, so listings can be prepared before launch.
 */
export function useExperiencesMeta() {
  // Keyed by who is asking: staff see Experiences before launch, so an answer
  // fetched while logged out must not stick after logging in.
  const userId = useAuthStore(s => s.user?.id ?? null);
  const q = useQuery({
    queryKey: ['experiences-meta', userId],
    queryFn: () => experiencesAPI.meta().then(r => r.data),
    staleTime: 5 * 60 * 1000,
  });
  return {
    visible: !!q.data?.visible,
    enabled: !!q.data?.enabled,
    categories: q.data?.categories || [],
    trustChecks: q.data?.trust_checks || [],
    locations: q.data?.locations || [],
    commissionRate: q.data?.commission_rate,
    isLoading: q.isLoading,
  };
}
