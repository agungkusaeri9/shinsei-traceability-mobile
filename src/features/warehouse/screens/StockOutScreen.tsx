import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { ArrowUpFromLine } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { WarehouseStackParamList } from '../../../types';
import { colors } from '../../../theme';
import FinishedView from '../../../components/FinishedView';
import DetailRow from '../../../components/DetailRow';
import WarehouseHeader from '../components/WarehouseHeader';
import StockOutSelectOrder from '../components/stockout/StockOutSelectOrder';
import StockOutConfirmOrder from '../components/stockout/StockOutConfirmOrder';
import StockOutScanningList from '../components/stockout/StockOutScanningList';
import { useStockOutFlow } from '../hooks/useStockOutFlow';

type Props = {
  navigation: NativeStackNavigationProp<WarehouseStackParamList, 'StockOut'>;
};

const StockOutScreen: React.FC<Props> = ({ navigation }) => {
  const flow = useStockOutFlow({ onExit: () => navigation.goBack() });
  const {
    step,
    loadingOrders,
    loadingMoreOrders,
    hasMoreOrders,
    loadMoreOrdersFailed,
    orderSearch,
    orderStatuses,
    selectedOrderNumbers,
    requirements,
    loadingOrderDetail,
    scannedStkNumbers,
    isSubmitting,
    refreshing,
    pendingCount,
    availableCount,
    missingParts,
    orderDropdownOptions,
    headerSubtitle,
    onRefresh,
    handleOrderSearchChange,
    handleLoadMoreOrders,
    handleToggleOrderStatus,
    handleSelectOrders,
    handleFetchOrder,
    handleStartScan,
    handleSubmit,
    handleReset,
    handleBackToSelection,
    handleBackHeader,
  } = flow;

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.container}>
      <WarehouseHeader
        title="Stock Out"
        subtitle={headerSubtitle}
        icon={<ArrowUpFromLine color={colors.orange} size={18} />}
        iconBgColor={`${colors.orange}25`}
        onBack={handleBackHeader}
        compact={step === 'select_wo'}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.contentContainer}
      >
        {/* ── Step 1: Select Order ──────────────────────── */}
        {step === 'select_wo' && (
          <StockOutSelectOrder
            refreshing={refreshing}
            onRefresh={onRefresh}
            loadingOrders={loadingOrders}
            loadingMoreOrders={loadingMoreOrders}
            hasMoreOrders={hasMoreOrders}
            loadMoreOrdersFailed={loadMoreOrdersFailed}
            orderSearch={orderSearch}
            onOrderSearchChange={handleOrderSearchChange}
            onLoadMoreOrders={handleLoadMoreOrders}
            orderStatuses={orderStatuses}
            onToggleOrderStatus={handleToggleOrderStatus}
            orderOptions={orderDropdownOptions}
            selectedOrderNumbers={selectedOrderNumbers}
            onSelectOrders={handleSelectOrders}
            onSearch={handleFetchOrder}
            loadingOrderDetail={loadingOrderDetail}
            onCancel={() => navigation.goBack()}
          />
        )}

        {/* ── Step 2: Confirm Order ─────────────────────── */}
        {step === 'confirm_wo' && requirements && (
          <StockOutConfirmOrder
            orders={requirements.orders}
            availableCount={availableCount}
            missingParts={missingParts}
            onBack={handleBackToSelection}
            onStartScan={handleStartScan}
          />
        )}

        {/* ── Step 3: Scanning ──────────────────────────── */}
        {step === 'scanning' && requirements && (
          <StockOutScanningList
            parts={requirements.availableParts}
            finishPartOrders={requirements.orders}
            scannedStkNumbers={scannedStkNumbers}
            scannedCount={scannedStkNumbers.size}
            availableCount={availableCount}
            missingParts={missingParts}
            isSubmitting={isSubmitting}
            pendingCount={pendingCount}
            onSubmit={handleSubmit}
            onCancel={handleReset}
          />
        )}

        {/* ── Step 4: Finished ──────────────────────────── */}
        {step === 'finished' && requirements && (
          <FinishedView
            title="Stock Out Selesai!"
            subtitle={`Stock Out untuk ${requirements.orders.length} Order berhasil diproses`}
            summary={
              <>
                <DetailRow
                  layout="column"
                  label="Order Number"
                  value={requirements.orders
                    .map(order => order.orderNumber)
                    .join(', ')}
                />
                <DetailRow
                  layout="column"
                  label="Total STK Diproses"
                  value={String(scannedStkNumbers.size)}
                />
              </>
            }
            onReset={handleReset}
            resetLabel="Kembali ke Warehouse"
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  contentContainer: { flex: 1 },
});

export default StockOutScreen;
