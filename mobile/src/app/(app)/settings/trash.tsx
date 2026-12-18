import { Screen } from '../../../components/ui/Screen';
import { TrashList } from '../../../features/settings/TrashList';

export default function TrashScreen() {
  return (
    <Screen top={false}>
      <TrashList />
    </Screen>
  );
}
