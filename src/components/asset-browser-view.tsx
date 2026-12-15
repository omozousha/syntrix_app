import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { DeviceItem, PopItem } from '../services/api';
import { scrollToScreenTop } from '../lib/scroll';
import { AppLoader } from './app-loader';
import { useLocale } from '../lib/locale';
import {
  AssetBrowserHeader,
  AssetSearchBox,
  DeviceListScreen,
  type DeviceStatusFilter,
  type DeviceTypeSummary,
  PopDeviceTypeGrid,
  PopList,
} from './asset-browser-parts';

type AssetBrowserViewProps = {
  assetSearch: string;
  deviceStatusFilter: DeviceStatusFilter;
  filteredPops: PopItem[];
  filteredSelectedPopDevices: DeviceItem[];
  selectedAssetDeviceType: string | null;
  selectedPop: PopItem | null;
  selectedPopDevices: DeviceItem[];
  selectedPopDeviceTypeSummaries: DeviceTypeSummary[];
  popsCount: number;
  deviceCountByPopId: Map<string, number>;
  odpCountByPopId: Map<string, number>;
  isLoading?: boolean;
  onBackToPops: () => void;
  onBackToPopDetail: () => void;
  onOpenDevice: (device: DeviceItem) => void;
  onSelectDeviceType: (type: string) => void;
  onSelectPop: (pop: PopItem) => void;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: DeviceStatusFilter) => void;
};

export function AssetBrowserView({
  assetSearch,
  deviceStatusFilter,
  filteredPops,
  filteredSelectedPopDevices,
  selectedAssetDeviceType,
  selectedPop,
  selectedPopDevices,
  selectedPopDeviceTypeSummaries,
  popsCount,
  deviceCountByPopId,
  odpCountByPopId,
  isLoading = false,
  onBackToPops,
  onBackToPopDetail,
  onOpenDevice,
  onSelectDeviceType,
  onSelectPop,
  onSearchChange,
  onStatusFilterChange,
}: AssetBrowserViewProps) {
  const { t } = useLocale();
  const screen = !selectedPop ? 'pops' : selectedAssetDeviceType ? 'device-list' : 'pop-detail';
  const deviceTypeTitle = selectedAssetDeviceType || t('app.device');
  const countLabel =
    screen === 'pops'
      ? `${popsCount} POP`
      : screen === 'pop-detail'
        ? selectedPopDeviceTypeSummaries.length === 1
          ? `1 ${t('asset.type')}`
          : t('asset.typeCount', { count: selectedPopDeviceTypeSummaries.length })
        : filteredSelectedPopDevices.length === 1
          ? `1 ${t('asset.unit')}`
          : t('asset.unitCount', { count: filteredSelectedPopDevices.length });
  const searchPlaceholder =
    screen === 'pops'
      ? t('asset.searchPop')
      : screen === 'pop-detail'
        ? t('asset.searchDeviceType')
        : t('asset.searchDevice', { type: deviceTypeTitle });

  useEffect(() => {
    scrollToScreenTop();
  }, [screen, selectedAssetDeviceType, selectedPop?.id]);

  return (
    <motion.main
      key="assets"
      id="main-content"
      tabIndex={-1}
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="app-page-x app-page-bottom flex-1 space-y-8"
    >
      <div className="flex flex-col gap-4">
        <AssetBrowserHeader
          countLabel={countLabel}
          screen={screen}
          selectedPop={selectedPop}
          onBack={screen === 'device-list' ? onBackToPopDetail : onBackToPops}
        />
        <AssetSearchBox placeholder={searchPlaceholder} value={assetSearch} onChange={onSearchChange} />
      </div>

      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="asset-loading"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <AppLoader variant="card" label={t('asset.loading')} description={t('asset.loadingDescription')} />
          </motion.div>
        ) : screen === 'pops' ? (
          <motion.div key="pops" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <PopList
              deviceCountByPopId={deviceCountByPopId}
              filteredPops={filteredPops}
              odpCountByPopId={odpCountByPopId}
              onSelectPop={onSelectPop}
              searchQuery={assetSearch}
              onClearSearch={() => onSearchChange('')}
            />
          </motion.div>
        ) : screen === 'pop-detail' && selectedPop ? (
          <motion.div key="pop-detail" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <PopDeviceTypeGrid
              selectedPop={selectedPop}
              selectedPopDevices={selectedPopDevices}
              summaries={selectedPopDeviceTypeSummaries}
              onSelectDeviceType={onSelectDeviceType}
            />
          </motion.div>
        ) : (
          <motion.div key="device-list" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <DeviceListScreen
              deviceStatusFilter={deviceStatusFilter}
              deviceTypeTitle={deviceTypeTitle}
              filteredDevices={filteredSelectedPopDevices}
              onOpenDevice={onOpenDevice}
              onStatusFilterChange={onStatusFilterChange}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.main>
  );
}

export type { DeviceStatusFilter, DeviceTypeSummary };
