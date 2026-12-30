import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, SafeAreaView, ScrollView, Share, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Category, Receipt, categories, exportCsv, formatReportMonth, formatRupees, isDuplicate, localToday, monthSummary, parseRupees, reportMonths, searchReceipts, validDate } from './src/domain';
import { loadReceipts, saveReceipts } from './src/storage';
import { deletePhoto, persistPhoto } from './src/receiptPhoto';

type Tab = 'Home' | 'Add receipt' | 'Receipts';
const green = '#116b52', ink = '#1b3029', muted = '#6d7d74', cream = '#f7f5ef';
const today = localToday;

function Button({ label, onPress, outline = false, disabled = false }: { label: string; onPress: () => void; outline?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} style={[s.button, outline && s.outline, disabled && { opacity: 0.5 }]}><Text style={[s.buttonText, outline && { color: green }]}>{label}</Text></Pressable>;
}
function HeaderTitle({ tag, title }: { tag: string; title: string }) {
  return <View style={{ marginBottom: 14 }}><Text style={s.tag}>{tag}</Text><Text style={s.title}>{title}</Text></View>;
}
function ReceiptRow({ receipt, onDelete }: { receipt: Receipt; onDelete?: () => void }) {
  return <View style={s.row}>
    {receipt.photoUri ? <Image source={{ uri: receipt.photoUri }} style={s.thumb} /> : <View style={[s.thumb, s.thumbBlank]}><Text style={{ fontSize: 20, color: green }}>▤</Text></View>}
    <View style={{ flex: 1 }}><Text numberOfLines={1} style={s.rowName}>{receipt.merchant}</Text><Text style={s.rowMeta}>{receipt.category} · {receipt.purchasedOn}{receipt.sample ? ' · sample' : ''}</Text></View>
    <View style={{ alignItems: 'flex-end' }}><Text style={s.rowAmount}>{formatRupees(receipt.amountPaise)}</Text>{onDelete && <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${receipt.merchant} receipt`} onPress={onDelete}><Text style={s.delete}>Delete</Text></Pressable>}</View>
  </View>;
}
export default function App() {
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>('Home');
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [purchasedOn, setPurchasedOn] = useState(today());
  const [category, setCategory] = useState<Category>('Groceries');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [receiptQuery, setReceiptQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const currentMonth = today().slice(0, 7);
  const months = useMemo(() => reportMonths(receipts, currentMonth), [receipts, currentMonth]);
  const reportMonth = selectedMonth && months.includes(selectedMonth) ? selectedMonth : currentMonth;
  const monthIndex = months.indexOf(reportMonth);
  const summary = useMemo(() => monthSummary(receipts, reportMonth), [receipts, reportMonth]);
  const recent = useMemo(() => [...receipts].sort((a, b) => b.purchasedOn.localeCompare(a.purchasedOn) || b.createdAt.localeCompare(a.createdAt)), [receipts]);
  const matchingReceipts = useMemo(() => searchReceipts(recent, receiptQuery), [recent, receiptQuery]);
  const isSearching = receiptQuery.trim().length > 0;
  useEffect(() => { loadReceipts().then(setReceipts).catch(() => setError('Saved receipts could not be read.')).finally(() => setLoading(false)); }, []);

  async function update(next: Receipt[]) { await saveReceipts(next); setReceipts(next); }
  async function pick(camera: boolean) {
    setError('');
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) { setError('Camera permission is needed to photograph a receipt.'); return; }
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, base64: Platform.OS === 'web' };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setPhotoUri(Platform.OS === 'web' && asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      }
    } catch { setError('Could not open photos. You can enter the details manually.'); }
  }
  async function add() {
    setError('');
    const name = merchant.trim(), paise = parseRupees(amount);
    if (name.length < 2 || name.length > 80) { setError('Enter a merchant name between 2 and 80 characters.'); return; }
    if (paise === null) { setError('Enter an amount greater than zero, with at most two decimal places.'); return; }
    if (!validDate(purchasedOn)) { setError('Enter a real date in YYYY-MM-DD format that is not in the future.'); return; }
    if (isDuplicate(receipts, name, purchasedOn, paise)) { setError('A receipt with this merchant, date and amount is already saved.'); return; }
    setSaving(true);
    try {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const savedPhoto = photoUri ? await persistPhoto(photoUri, id) : undefined;
      await update([{ id, merchant: name, amountPaise: paise, purchasedOn, category, photoUri: savedPhoto, createdAt: new Date().toISOString() }, ...receipts]);
      setMerchant(''); setAmount(''); setPurchasedOn(today()); setCategory('Groceries'); setPhotoUri(undefined); setReceiptQuery(''); setTab('Receipts');
    } catch { setError('Could not save the receipt. Check available storage and try again.'); }
    finally { setSaving(false); }
  }
  async function sample() {
    setError('');
    try { await update([{ id: `sample-${Date.now()}`, merchant: 'Demo Market', amountPaise: 79900, purchasedOn: today(), category: 'Groceries', createdAt: new Date().toISOString(), sample: true }, ...receipts]); setReceiptQuery(''); }
    catch { setError('Could not save sample data.'); }
  }
  function remove(receipt: Receipt) {
    const run = async () => { try { await update(receipts.filter(r => r.id !== receipt.id)); await deletePhoto(receipt.photoUri); } catch { setError('The receipt or its photo could not be fully deleted.'); } };
    if (Platform.OS === 'web') { if (window.confirm(`Delete receipt from ${receipt.merchant}?`)) void run(); }
    else Alert.alert('Delete receipt?', `Remove ${receipt.merchant} from this device?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => void run() }]);
  }
  async function exportData() {
    const csv = exportCsv(recent);
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'perkbook-receipts.csv'; link.click(); URL.revokeObjectURL(url);
    } else await Share.share({ title: 'Perkbook receipt export', message: csv });
  }

  return <SafeAreaView style={s.safe}><StatusBar style="dark" /><View style={[s.shell, width > 700 && s.desktop]}>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.brandRow}><View style={s.logo}><Text style={s.logoText}>P</Text></View><View><Text style={s.brand}>perkbook</Text><Text style={s.brandTag}>YOUR EVERYDAY RECEIPT WALLET</Text></View></View>
      {error ? <View style={s.error}><Text style={s.errorText}>{error}</Text></View> : null}
      {loading ? <View style={s.loading}><ActivityIndicator color={green} /><Text style={s.muted}>Loading your wallet...</Text></View> : tab === 'Home' ? <>
        <View style={s.hero}><Text style={s.heroTag}>{reportMonth === currentMonth ? 'THIS MONTH · ' : ''}{formatReportMonth(reportMonth).toUpperCase()}</Text><Text style={s.heroAmount}>{formatRupees(summary.spendPaise)}</Text><Text style={s.heroCaption}>tracked spending across {summary.count} {summary.count === 1 ? 'receipt' : 'receipts'}</Text><View style={s.heroLine} /><View style={s.between}><Text style={s.heroFoot}>YOUR DATA STAYS ON THIS DEVICE</Text><Text style={s.heroArrow}>↗</Text></View></View>
        {months.length > 1 && <View style={[s.between, { marginBottom: 16 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Older reporting month" disabled={monthIndex === months.length - 1} onPress={() => setSelectedMonth(months[monthIndex + 1])}>
            <Text style={[s.link, monthIndex === months.length - 1 && { opacity: 0.4 }]}>← Older</Text>
          </Pressable>
          <Text accessibilityLiveRegion="polite" style={s.muted}>Monthly report</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Newer reporting month" disabled={monthIndex === 0} onPress={() => setSelectedMonth(months[monthIndex - 1])}>
            <Text style={[s.link, monthIndex === 0 && { opacity: 0.4 }]}>Newer →</Text>
          </Pressable>
        </View>}
        <View style={s.metrics}><View style={s.metric}><Text style={s.metricNumber}>{receipts.length}</Text><Text style={s.metricLabel}>Total receipts</Text></View><View style={s.metric}><Text style={s.metricNumber}>{new Set(receipts.map(r => r.merchant.toLowerCase())).size}</Text><Text style={s.metricLabel}>Merchants</Text></View></View>
        <HeaderTitle tag="SPEND INTELLIGENCE" title="Where it went" />
        {summary.byCategory.length ? <View style={s.card}>{summary.byCategory.map(item => <View key={item.category} style={s.categoryRow}><View style={s.between}><Text style={s.rowName}>{item.category}</Text><Text style={s.rowAmount}>{formatRupees(item.amountPaise)}</Text></View><View style={s.track}><View style={[s.fill, { width: `${Math.max(4, item.amountPaise / summary.spendPaise * 100)}%` }]} /></View></View>)}</View> : <View style={s.empty}><Text style={s.emptyIcon}>◫</Text><Text style={s.emptyTitle}>A clearer picture starts here.</Text><Text style={s.muted}>Add a receipt to see your monthly spending by category.</Text><Button label="Add your first receipt" onPress={() => setTab('Add receipt')} /><Pressable onPress={() => void sample()}><Text style={s.link}>Or try a clearly marked sample</Text></Pressable></View>}
        {recent.length > 0 && <><View style={[s.between, { marginTop: 30 }]}><HeaderTitle tag="YOUR RECORDS" title="Latest receipts" /><Pressable onPress={() => setTab('Receipts')}><Text style={s.link}>View all →</Text></Pressable></View><View style={s.card}>{recent.slice(0, 3).map(r => <ReceiptRow key={r.id} receipt={r} />)}</View></>}
      </> : tab === 'Add receipt' ? <>
        <HeaderTitle tag="CAPTURE & ORGANIZE" title="Add a receipt" />
        <Text style={s.muted}>Photograph a bill or choose one from your library, then confirm the details. This pilot does not perform OCR or merchant verification.</Text>
        <View style={s.photo}>{photoUri ? <Image source={{ uri: photoUri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : <><Text style={s.emptyIcon}>▧</Text><Text style={s.emptyTitle}>Keep the proof with the purchase</Text><Text style={s.muted}>JPG or PNG works best</Text></>}</View>
        <View style={s.photoButtons}><View style={{ flex: 1 }}><Button label="Take photo" onPress={() => void pick(true)} /></View><View style={{ flex: 1 }}><Button label="Choose image" onPress={() => void pick(false)} outline /></View></View>
        <Text style={s.label}>MERCHANT</Text><TextInput style={s.input} placeholder="e.g. Local Market" placeholderTextColor="#9aa9a0" value={merchant} onChangeText={setMerchant} maxLength={80} autoCapitalize="words" />
        <View style={s.photoButtons}><View style={{ flex: 1 }}><Text style={s.label}>AMOUNT (₹)</Text><TextInput style={s.input} placeholder="0.00" placeholderTextColor="#9aa9a0" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" /></View><View style={{ flex: 1 }}><Text style={s.label}>DATE</Text><TextInput style={s.input} placeholder="YYYY-MM-DD" placeholderTextColor="#9aa9a0" value={purchasedOn} onChangeText={setPurchasedOn} keyboardType="numbers-and-punctuation" /></View></View>
        <Text style={s.label}>CATEGORY</Text><View style={s.chips}>{categories.map(item => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === category }} onPress={() => setCategory(item)} style={[s.chip, item === category && s.chipSelected]}><Text style={[s.chipText, item === category && { color: '#fff' }]}>{item}</Text></Pressable>)}</View>
        <View style={{ marginTop: 26 }}><Button label={saving ? 'Saving...' : 'Save receipt'} onPress={() => void add()} disabled={saving} /></View>
        <Text style={s.privacy}>Private by default. Records stay on this device until you export or delete them.</Text>
      </> : <>
        <View style={s.between}><HeaderTitle tag="YOUR ARCHIVE" title="Receipts" />{recent.length > 0 && <Pressable accessibilityRole="button" onPress={() => void exportData()}><Text style={s.link}>Export all CSV ↗</Text></Pressable>}</View>
        {recent.length > 0 ? <>
          <View style={s.between}>
            <Text style={s.label}>SEARCH RECEIPTS</Text>
            {receiptQuery.length > 0 && (
              <Pressable accessibilityRole="button" onPress={() => setReceiptQuery('')}>
                <Text style={s.link}>Clear search</Text>
              </Pressable>
            )}
          </View>
          <TextInput
            accessibilityLabel="Search receipts"
            style={s.input}
            placeholder="Merchant, category, or YYYY-MM-DD"
            placeholderTextColor="#6d7d74"
            value={receiptQuery}
            onChangeText={setReceiptQuery}
            autoCorrect={false}
          />
          <Text accessibilityLiveRegion="polite" style={[s.muted, { marginVertical: 14 }]}>
            {isSearching
              ? `${matchingReceipts.length} of ${recent.length} matching`
              : `${recent.length} saved ${recent.length === 1 ? 'receipt' : 'receipts'} · newest first`}
          </Text>
          {matchingReceipts.length > 0 ? (
            <View style={s.card}>
              {matchingReceipts.map(receipt => <ReceiptRow key={receipt.id} receipt={receipt} onDelete={() => remove(receipt)} />)}
            </View>
          ) : (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>No matching receipts</Text>
              <Text style={s.muted}>Try a merchant name, category, or purchase date.</Text>
            </View>
          )}
        </> : <View style={s.empty}><Text style={s.emptyIcon}>▤</Text><Text style={s.emptyTitle}>Nothing filed yet.</Text><Text style={s.muted}>Your receipts will appear here after you add one.</Text><Button label="Add receipt" onPress={() => setTab('Add receipt')} /></View>}
        <View style={s.info}><Text style={s.infoTitle}>Built for a practical pilot</Text><Text style={s.infoText}>This is an offline-first receipt organizer. It does not issue cash, points, or merchant rewards. Production rollout would require accounts, secure cloud backup, receipt OCR, and merchant verification.</Text></View>
      </>}
    </ScrollView>
    <View style={s.nav}>{(['Home', 'Add receipt', 'Receipts'] as Tab[]).map(item => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: tab === item }} onPress={() => { setError(''); setTab(item); }} style={[s.navItem, tab === item && s.navActive]}><Text style={[s.navIcon, tab === item && { color: green }]}>{item === 'Home' ? '⌂' : item === 'Add receipt' ? '+' : '▤'}</Text><Text style={[s.navText, tab === item && { color: green }]}>{item}</Text></Pressable>)}</View>
  </View></SafeAreaView>;
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: cream }, shell: { flex: 1, backgroundColor: cream }, desktop: { width: 480, alignSelf: 'center', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#e4e8e2' }, content: { paddingHorizontal: 24, paddingTop: 30, paddingBottom: 40 },
  brandRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 32, gap: 11 }, logo: { width: 40, height: 40, borderRadius: 13, backgroundColor: green, alignItems: 'center', justifyContent: 'center' }, logoText: { color: '#fff', fontSize: 25, fontWeight: '800' }, brand: { fontSize: 22, fontWeight: '800', color: ink, letterSpacing: -1 }, brandTag: { color: muted, fontSize: 8, fontWeight: '700', letterSpacing: 1.4 },
  tag: { fontSize: 9, fontWeight: '800', color: green, letterSpacing: 1.6, marginBottom: 5 }, title: { fontSize: 25, fontWeight: '700', color: ink, letterSpacing: -0.8 }, muted: { color: muted, fontSize: 13, lineHeight: 19, textAlign: 'center' }, link: { color: green, fontSize: 12, fontWeight: '700', paddingVertical: 8 },
  hero: { backgroundColor: green, borderRadius: 24, padding: 25, marginBottom: 14 }, heroTag: { color: '#b5e9d6', fontSize: 10, letterSpacing: 1.5, fontWeight: '700' }, heroAmount: { color: '#fff', fontSize: 44, fontWeight: '700', marginTop: 14, letterSpacing: -2 }, heroCaption: { color: '#e3f2eb', fontSize: 13 }, heroLine: { height: 1, backgroundColor: '#479d84', marginTop: 24, marginBottom: 16 }, heroFoot: { fontSize: 9, fontWeight: '700', letterSpacing: 1.2, color: '#d0f0e3' }, heroArrow: { color: '#d0f0e3', fontSize: 19 },
  metrics: { flexDirection: 'row', gap: 12, marginBottom: 34 }, metric: { flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: '#e8ebe5' }, metricNumber: { fontSize: 27, fontWeight: '700', color: ink }, metricLabel: { color: muted, fontSize: 12, marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 18, paddingVertical: 4, borderWidth: 1, borderColor: '#e8ebe5' }, between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, categoryRow: { paddingVertical: 15 }, track: { height: 7, borderRadius: 10, backgroundColor: '#e9f1eb', overflow: 'hidden', marginTop: 10 }, fill: { height: 7, borderRadius: 10, backgroundColor: '#55b990' },
  empty: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e8ebe5', borderRadius: 20, alignItems: 'center', padding: 26, gap: 12 }, emptyIcon: { fontSize: 32, color: green }, emptyTitle: { fontSize: 18, fontWeight: '700', color: ink, textAlign: 'center' }, button: { minHeight: 46, borderRadius: 12, backgroundColor: green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }, outline: { backgroundColor: '#fff', borderWidth: 1, borderColor: green }, buttonText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 11, alignItems: 'center', paddingVertical: 14, borderBottomColor: '#eef0ec', borderBottomWidth: 1 }, thumb: { width: 42, height: 42, borderRadius: 10 }, thumbBlank: { backgroundColor: '#e6f3eb', alignItems: 'center', justifyContent: 'center' }, rowName: { color: ink, fontSize: 13, fontWeight: '700' }, rowMeta: { color: muted, fontSize: 10, marginTop: 4 }, rowAmount: { color: ink, fontSize: 13, fontWeight: '700' }, delete: { color: '#b74b46', fontSize: 10, marginTop: 7 },
  photo: { marginTop: 21, height: 180, borderRadius: 20, borderWidth: 1, borderColor: '#bdd9c9', borderStyle: 'dashed', backgroundColor: '#edf5ed', alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' }, photoButtons: { flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 20 }, label: { fontSize: 10, fontWeight: '800', color: ink, letterSpacing: 1.1, marginTop: 14, marginBottom: 8 }, input: { backgroundColor: '#fff', color: ink, borderWidth: 1, borderColor: '#dce3da', borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 14 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { borderRadius: 20, borderWidth: 1, borderColor: '#dce3da', paddingHorizontal: 13, paddingVertical: 9, backgroundColor: '#fff' }, chipSelected: { backgroundColor: green, borderColor: green }, chipText: { color: ink, fontSize: 12, fontWeight: '600' }, privacy: { textAlign: 'center', fontSize: 11, color: muted, lineHeight: 16, marginTop: 16 },
  nav: { height: 70, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e7ebe5', flexDirection: 'row', justifyContent: 'space-around' }, navItem: { flex: 1, justifyContent: 'center', alignItems: 'center' }, navActive: { borderTopWidth: 2, borderTopColor: green }, navIcon: { color: '#84958e', fontSize: 22, fontWeight: '600' }, navText: { color: '#84958e', fontSize: 10, fontWeight: '600' }, loading: { padding: 35, alignItems: 'center', gap: 10 }, error: { backgroundColor: '#fff0ee', borderRadius: 10, padding: 12, marginBottom: 16 }, errorText: { color: '#9d3933', fontSize: 12 }, info: { marginTop: 26, padding: 18, backgroundColor: '#e8f2ec', borderRadius: 16 }, infoTitle: { color: ink, fontWeight: '700', fontSize: 13 }, infoText: { color: '#4e665c', fontSize: 11, lineHeight: 17, marginTop: 6 },
});
