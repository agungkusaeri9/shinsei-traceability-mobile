import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { CheckCircle2, Factory } from 'lucide-react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { SmtStackParamList } from '../../../types';
import { colors } from '../../../theme';
import SmtHeader from '../components/SmtHeader';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import InlineDropdown from '../../warehouse/components/InlineDropdown';
import InfoBanner from '../../warehouse/components/InfoBanner';
import LoadingRow from '../../../components/LoadingRow';
import FinishedView from '../../../components/FinishedView';
import { useSmtFinishFlow } from '../hooks/useSmtFinishFlow';
import { smtProcessColors } from '../constants/processColors';
import ProductGroupSection from '../components/ProductGroupSection';

type Props = {
  navigation: NativeStackNavigationProp<SmtStackParamList, 'Finish'>;
};

const FinishScreen: React.FC<Props> = ({ navigation }) => {
  const {
    loadingLots,
    loadingMoreLots,
    hasMoreLots,
    loadMoreLotsFailed,
    lotSearch,
    refreshing,
    selectedLotNumber,
    productGroups,
    stkCount,
    stkCountError,
    loadingOrderDetail,
    isSubmitting,
    isSuccess,
    lotOptions,
    onRefresh,
    handleLotSearchChange,
    handleLoadMoreLots,
    handleLotSelection,
    handleStkCountChange,
    handleSubmitFinish,
    handleReset,
  } = useSmtFinishFlow();

  return (
    <View style={styles.container}>
      <SmtHeader
        title="SMT Finish"
        subtitle="Konfirmasi & Selesaikan Proses SMT"
        icon={<CheckCircle2 color={smtProcessColors.finish.accent} size={18} />}
        iconBgColor={smtProcessColors.finish.badgeBackground}
        onBack={() =>
          navigation.canGoBack()
            ? navigation.goBack()
            : navigation.navigate('SmtHome')
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {isSuccess ? (
          <FinishedView
            title="SMT Finish Selesai!"
            subtitle={`Lot Number ${selectedLotNumber} berhasil di-finish`}
            resetLabel="Proses Order Lain"
            onReset={handleReset}
            scrollable={false}
          />
        ) : (
          <>
            <InfoBanner
              icon={<Factory color={colors.primary} size={20} />}
              text="Cari / pilih Lot Number untuk melakukan konfirmasi & finish SMT"
              bgColor={`${colors.primary}12`}
            />

            <InlineDropdown
              label="Lot Number"
              options={loadingLots ? [] : lotOptions}
              selectedValue={selectedLotNumber || ''}
              onSelect={handleLotSelection}
              placeholder={
                loadingLots ? 'Memuat data Order Lot...' : 'Pilih Lot Number...'
              }
              searchPlaceholder="Cari Lot Number..."
              onSearchChange={handleLotSearchChange}
              remoteSearch
              listKey={lotSearch}
              onEndReached={
                hasMoreLots && !loadingMoreLots && !loadMoreLotsFailed
                  ? handleLoadMoreLots
                  : undefined
              }
              listFooter={
                loadingMoreLots ? (
                  <ActivityIndicator
                    style={styles.listFooter}
                    color={colors.primary}
                    accessibilityLabel="Memuat lot berikutnya"
                  />
                ) : hasMoreLots ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={handleLoadMoreLots}
                    style={styles.listFooter}
                  >
                    <Text style={styles.listFooterText}>
                      {loadMoreLotsFailed ? 'Coba lagi' : 'Muat lot berikutnya'}
                    </Text>
                  </TouchableOpacity>
                ) : null
              }
              emptyMessage={
                loadingLots ? 'Memuat lot...' : 'Lot Number tidak ditemukan.'
              }
              clearable
            />

            {loadingOrderDetail && (
              <LoadingRow text="Memuat detail Order Lot..." />
            )}

            {productGroups.length > 0 &&
              !loadingOrderDetail &&
              selectedLotNumber && (
                <>
                  <Text style={styles.sectionTitle}>Product dalam Lot</Text>
                  {productGroups.map((group, index) => (
                    <ProductGroupSection
                      key={`${group.code}-${index}`}
                      group={group}
                      initiallyExpanded={index === 0}
                    />
                  ))}

                  <Input
                    label="STK Count *"
                    value={stkCount}
                    onChangeText={handleStkCountChange}
                    placeholder="Masukkan jumlah STK"
                    keyboardType="number-pad"
                    returnKeyType="done"
                    error={stkCountError}
                    containerStyle={styles.stkCountInput}
                  />

                  <Button
                    title="Submit Finish SMT"
                    onPress={handleSubmitFinish}
                    isLoading={isSubmitting}
                    disabled={isSubmitting}
                    style={styles.submitBtn}
                  />
                </>
              )}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: 20, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 16,
  },
  submitBtn: {
    marginTop: 20,
    paddingVertical: 12,
  },
  stkCountInput: {
    marginTop: 16,
    marginBottom: 0,
  },
  listFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  listFooterText: { color: colors.textSecondary, fontSize: 13 },
});

export default FinishScreen;
