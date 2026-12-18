import { Screen } from '../../../components/ui/Screen';
import { useAuth } from '../../../auth/useAuth';
import { ProfileForm } from '../../../features/settings/ProfileForm';

export default function ProfileScreen() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Screen top={false}>
      <ProfileForm user={user} />
    </Screen>
  );
}
