import { useState } from 'react';
import { View } from 'react-native';

import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { CatalogList } from '../../../features/settings/lists/CatalogList';
import { CATALOGS } from '../../../features/settings/lists/catalogs';
import { useCatalog } from '../../../features/settings/lists/useCatalog';
import { useTheme } from '../../../theme/useTheme';

export default function ListsScreen() {
  const { colors } = useTheme();
  const states = [useCatalog(CATALOGS[0]), useCatalog(CATALOGS[1]), useCatalog(CATALOGS[2])];
  const [active, setActive] = useState(0);

  const header = (
    <SegmentedControl
      label="Listas"
      onChange={(value) => setActive(Number(value))}
      segments={CATALOGS.map(({ title }, index) => ({
        value: String(index),
        label: title,
        count: states[index].loading || states[index].error ? undefined : states[index].items.length,
      }))}
      value={String(active)}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      <CatalogList catalog={CATALOGS[active]} header={header} key={CATALOGS[active].key} state={states[active]} />
    </View>
  );
}
