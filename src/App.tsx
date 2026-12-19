import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { FilePlus2, History, Settings, WifiOff } from 'lucide-react';
import type {
  AppView,
  ExpenseTemplate,
  SyncMode,
  TransactionFormData,
  TransactionRecord,
  TransactionStatus,
} from './types/trading';
import { EMPTY_TRANSACTION_FORM } from './lib/seedData';
import { calculateTransactionMargins } from './lib/calculations';
import { generateId } from './lib/formatters';
import {
  auth,
  isFirebaseConfigured,
  signInWithGoogle,
  signOutAccount,
  testFirestoreConnection,
} from './lib/firebase';
import {
  createCloudTransaction,
  deleteCloudTemplate,
  deleteCloudTransaction,
  fetchCloudTemplates,
  fetchCloudTransactions,
  loadLocalTemplates,
  loadLocalTransactions,
  sanitizeFormData,
  saveCloudTemplate,
  saveLocalTemplates,
  saveLocalTransactions,
  seedCloudIfEmpty,
  updateCloudTransaction,
} from './lib/repository';
import { exportAllToJSON, exportTransactionsToCSV } from './lib/exportUtils';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TransactionFormView } from './components/TransactionFormView';
import { TransactionListView } from './components/TransactionListView';
import { SettingsView } from './components/SettingsView';
import { WhatsAppShareSheet } from './components/WhatsAppShareSheet';
import { ConfirmModal } from './components/ConfirmModal';
import { SaveTemplateModal } from './components/SaveTemplateModal';
import { Toast, type ToastMessage } from './components/Toast';

function MainApp() {
  const isOnline = useOnlineStatus();

  const [view, setView] = useState<AppView>('form');
  const [focusSearch, setFocusSearch] = useState(false);

  const [authReady, setAuthReady] = useState(!isFirebaseConfigured || !auth);
  const [user, setUser] = useState<User | null>(null);
  const [firestoreReachable, setFirestoreReachable] = useState<boolean | null>(
    null
  );

  const [records, setRecords] = useState<TransactionRecord[]>(() =>
    loadLocalTransactions()
  );
  const [templates, setTemplates] = useState<ExpenseTemplate[]>(() =>
    loadLocalTemplates()
  );

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [form, setForm] = useState<TransactionFormData>(() => {
    const local = loadLocalTransactions();
    if (local.length > 0) {
      const first = local[0];
      return {
        name: first.name,
        source: first.source,
        coordinates: first.coordinates,
        status: first.status,
        primaryUnit: first.primaryUnit,
        quantity: first.quantity,
        buyPricePerUnit: first.buyPricePerUnit,
        sellPricePerUnit: first.sellPricePerUnit,
        conversionEnabled: first.conversionEnabled,
        avgWeightKgPerPcs: first.avgWeightKgPerPcs,
        shrinkagePercent: first.shrinkagePercent,
        expenses: first.expenses,
        partner: first.partner,
        notes: first.notes,
      };
    }
    return { ...EMPTY_TRANSACTION_FORM };
  });
  const [editingId, setEditingId] = useState<string | null>(() => {
    const local = loadLocalTransactions();
    return local.length > 0 ? local[0].id : null;
  });
  const [originalStatus, setOriginalStatus] =
    useState<TransactionStatus | null>(() => {
      const local = loadLocalTransactions();
      return local.length > 0 ? local[0].status : null;
    });

  const [shareOpen, setShareOpen] = useState(false);
  const [saveTplOpen, setSaveTplOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TransactionRecord | null>(
    null
  );
  const [deleteTplTarget, setDeleteTplTarget] =
    useState<ExpenseTemplate | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const syncMode: SyncMode = user && isFirebaseConfigured ? 'cloud' : 'local';

  const notify = useCallback(
    (type: 'success' | 'error' | 'info', text: string) => {
      setToast({ id: generateId('toast'), type, text });
    },
    []
  );

  // Startup connection check & Auth subscription
  useEffect(() => {
    if (isFirebaseConfigured) {
      testFirestoreConnection().then((ok) => setFirestoreReachable(ok));
    }
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadCloudData = useCallback(
    async (uid: string) => {
      setSyncing(true);
      setLoading(true);
      try {
        const [txs, tpls] = await Promise.all([
          fetchCloudTransactions(uid),
          fetchCloudTemplates(uid),
        ]);
        setRecords(txs);
        setTemplates(tpls);
        if (txs.length > 0 && editingId && !txs.some((t) => t.id === editingId)) {
          const first = txs[0];
          setForm({
            name: first.name,
            source: first.source,
            coordinates: first.coordinates,
            status: first.status,
            primaryUnit: first.primaryUnit,
            quantity: first.quantity,
            buyPricePerUnit: first.buyPricePerUnit,
            sellPricePerUnit: first.sellPricePerUnit,
            conversionEnabled: first.conversionEnabled,
            avgWeightKgPerPcs: first.avgWeightKgPerPcs,
            shrinkagePercent: first.shrinkagePercent,
            expenses: first.expenses,
            partner: first.partner,
            notes: first.notes,
          });
          setEditingId(first.id);
          setOriginalStatus(first.status);
        }
      } catch (error) {
        console.error('Gagal memuat data cloud:', error);
        notify('error', 'Gagal memuat data cloud. Periksa koneksi & aturan Firestore.');
      } finally {
        setSyncing(false);
        setLoading(false);
      }
    },
    [editingId, notify]
  );

  // React to auth changes
  useEffect(() => {
    if (!authReady) return;
    if (user && isFirebaseConfigured) {
      loadCloudData(user.uid);
    } else {
      setRecords(loadLocalTransactions());
      setTemplates(loadLocalTemplates());
    }
  }, [authReady, user]); // eslint-disable-line react-hooks/exhaustive-deps

  const openNewTransaction = () => {
    setForm({
      ...EMPTY_TRANSACTION_FORM,
      expenses: [
        { id: generateId('exp'), name: 'Angkut Truk', basis: 'Lump Sum', rate: 0 },
      ],
    });
    setEditingId(null);
    setOriginalStatus(null);
    setView('form');
  };

  const openEditTransaction = (record: TransactionRecord) => {
    setForm({
      name: record.name,
      source: record.source,
      coordinates: record.coordinates,
      status: record.status,
      primaryUnit: record.primaryUnit,
      quantity: record.quantity,
      buyPricePerUnit: record.buyPricePerUnit,
      sellPricePerUnit: record.sellPricePerUnit,
      conversionEnabled: record.conversionEnabled,
      avgWeightKgPerPcs: record.avgWeightKgPerPcs,
      shrinkagePercent: record.shrinkagePercent,
      expenses: record.expenses.map((e) => ({ ...e })),
      partner: { ...record.partner },
      notes: record.notes,
    });
    setEditingId(record.id);
    setOriginalStatus(record.status);
    setView('form');
  };

  const handleDuplicateForm = (source: TransactionFormData) => {
    const duplicated: TransactionFormData = {
      ...source,
      name: source.name ? `${source.name} (Salinan)` : 'Transaksi Baru (Salinan)',
      status: 'Survei',
      expenses: source.expenses.map((e) => ({ ...e, id: generateId('exp') })),
      partner: { ...source.partner },
    };
    setForm(duplicated);
    setEditingId(null);
    setOriginalStatus(null);
    setView('form');
    notify('info', 'Salinan transaksi siap diedit. Tekan Simpan untuk mencatat.');
  };

  const handleSaveTransaction = async () => {
    setSaving(true);
    try {
      const clean = sanitizeFormData(form);
      const { summary } = calculateTransactionMargins(clean);

      if (syncMode === 'cloud' && user) {
        if (editingId) {
          const updated = await updateCloudTransaction(user.uid, editingId, clean);
          setRecords((prev) =>
            prev
              .map((r) =>
                r.id === editingId
                  ? { ...updated, createdAtMs: r.createdAtMs }
                  : r
              )
              .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
          );
          setOriginalStatus(updated.status);
          notify('success', 'Transaksi berhasil diperbarui di Cloud.');
        } else {
          const created = await createCloudTransaction(user.uid, clean);
          setRecords((prev) => [created, ...prev]);
          setEditingId(created.id);
          setOriginalStatus(created.status);
          notify('success', 'Transaksi baru berhasil disimpan ke Cloud.');
        }
      } else {
        const now = Date.now();
        if (editingId) {
          const nextRecords = records
            .map((r) =>
              r.id === editingId
                ? { ...clean, id: editingId, ownerId: 'local_preview', summary, createdAtMs: r.createdAtMs, updatedAtMs: now }
                : r
            )
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
          setRecords(nextRecords);
          saveLocalTransactions(nextRecords);
          setOriginalStatus(clean.status);
          notify('success', 'Transaksi diperbarui di Mode Lokal.');
        } else {
          const newRec: TransactionRecord = {
            ...clean,
            id: generateId('trx'),
            ownerId: 'local_preview',
            summary,
            createdAtMs: now,
            updatedAtMs: now,
          };
          const nextRecords = [newRec, ...records];
          setRecords(nextRecords);
          saveLocalTransactions(nextRecords);
          setEditingId(newRec.id);
          setOriginalStatus(newRec.status);
          notify('success', 'Transaksi disimpan di Mode Lokal.');
        }
      }
    } catch (error) {
      console.error('Gagal menyimpan transaksi:', error);
      notify('error', 'Gagal menyimpan transaksi. Periksa input atau izin database.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteTransaction = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      if (syncMode === 'cloud' && user) {
        await deleteCloudTransaction(id);
      }
      const nextRecords = records.filter((r) => r.id !== id);
      setRecords(nextRecords);
      if (syncMode === 'local') {
        saveLocalTransactions(nextRecords);
      }
      if (editingId === id) {
        setEditingId(null);
        setOriginalStatus(null);
      }
      notify('success', 'Transaksi berhasil dihapus.');
    } catch (error) {
      console.error('Gagal menghapus transaksi:', error);
      notify('error', 'Gagal menghapus transaksi.');
    }
  };

  const handleSaveTemplate = async (name: string, commodityType: string) => {
    try {
      if (syncMode === 'cloud' && user) {
        const saved = await saveCloudTemplate(
          user.uid,
          name,
          commodityType,
          form.expenses
        );
        setTemplates((prev) => [saved, ...prev]);
        notify('success', `Template "${name}" disimpan ke Cloud.`);
      } else {
        const now = Date.now();
        const tpl: ExpenseTemplate = {
          id: generateId('tpl'),
          ownerId: 'local_preview',
          name,
          commodityType,
          items: form.expenses.map((e) => ({ ...e, id: generateId('exp') })),
          createdAtMs: now,
          updatedAtMs: now,
        };
        const nextTpls = [tpl, ...templates];
        setTemplates(nextTpls);
        saveLocalTemplates(nextTpls);
        notify('success', `Template "${name}" disimpan di Mode Lokal.`);
      }
    } catch (error) {
      console.error('Gagal menyimpan template:', error);
      notify('error', 'Gagal menyimpan template biaya.');
    }
  };

  const confirmDeleteTemplate = async () => {
    if (!deleteTplTarget) return;
    const id = deleteTplTarget.id;
    setDeleteTplTarget(null);
    try {
      if (syncMode === 'cloud' && user) {
        await deleteCloudTemplate(id);
      }
      const nextTpls = templates.filter((t) => t.id !== id);
      setTemplates(nextTpls);
      if (syncMode === 'local') {
        saveLocalTemplates(nextTpls);
      }
      notify('success', 'Template biaya dihapus.');
    } catch (error) {
      console.error('Gagal menghapus template:', error);
      notify('error', 'Gagal menghapus template.');
    }
  };

  const handleSignInGoogle = async () => {
    try {
      await signInWithGoogle();
      notify('success', 'Berhasil masuk dengan akun Google.');
    } catch (error) {
      console.error('Login Google gagal:', error);
      notify('error', 'Gagal masuk dengan Google. Coba lagi.');
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setUser(null);
    notify('info', 'Anda telah keluar. Beralih ke Mode Lokal.');
  };

  const handleSeedCloud = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const seeded = await seedCloudIfEmpty(user.uid);
      setRecords(seeded.transactions);
      setTemplates(seeded.templates);
      if (seeded.transactions.length > 0) {
        openEditTransaction(seeded.transactions[0]);
      }
      notify('success', 'Contoh data Batubata & Ban Bekas berhasil ditambahkan.');
    } catch (error) {
      console.error('Gagal memuat contoh data:', error);
      notify('error', 'Gagal menambahkan contoh data ke Cloud.');
    } finally {
      setSyncing(false);
    }
  };

  const handleExportCSV = () => {
    if (records.length === 0) {
      notify('info', 'Belum ada transaksi untuk diekspor.');
      return;
    }
    exportTransactionsToCSV(records);
    notify('success', 'File CSV berhasil diunduh.');
  };

  const handleExportJSON = () => {
    exportAllToJSON(records, templates);
    notify('success', 'Cadangan JSON berhasil diunduh.');
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#F5F5F0]">
      {/* Centered mobile shell on desktop, edge-to-edge on mobile */}
      <div className="relative mx-auto min-h-screen w-full max-w-[540px] bg-[#0D0D0D] sm:border-x sm:border-[#332C1E]/50 sm:shadow-2xl sm:shadow-black/80">
        {/* Offline Banner */}
        {!isOnline && (
          <div className="flex items-center justify-center gap-2 bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#0D0D0D]">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Mode Offline — Data tersimpan di perangkat &amp; sinkron saat online</span>
          </div>
        )}

        {/* Local Preview Banner */}
        {isOnline && syncMode === 'local' && view !== 'settings' && (
          <div className="flex items-center justify-between gap-2 bg-[#171717] border-b border-[#332C1E] px-4 py-2 text-[11px] text-[#A9A59B]">
            <span>Mode Lokal aktif. Masuk Google untuk sinkronisasi cloud.</span>
            <button
              type="button"
              onClick={() => setView('settings')}
              className="font-bold text-[#E0C15A] whitespace-nowrap shrink-0 hover:underline"
            >
              Sinkronkan
            </button>
          </div>
        )}

        {view === 'form' && (
          <TransactionFormView
            form={form}
            editingId={editingId}
            originalStatus={originalStatus}
            templates={templates}
            saving={saving}
            syncMode={syncMode}
            onChange={setForm}
            onSave={handleSaveTransaction}
            onBackToHistory={() => {
              setFocusSearch(false);
              setView('history');
            }}
            onOpenSearch={() => {
              setFocusSearch(true);
              setView('history');
            }}
            onOpenSettings={() => setView('settings')}
            onDuplicate={() => handleDuplicateForm(form)}
            onOpenSaveTemplate={() => setSaveTplOpen(true)}
            onOpenShareSheet={() => setShareOpen(true)}
            onExportCSV={handleExportCSV}
            onExportJSON={handleExportJSON}
            onNotify={notify}
          />
        )}

        {view === 'history' && (
          <TransactionListView
            records={records}
            loading={loading}
            autoFocusSearch={focusSearch}
            onNewTransaction={openNewTransaction}
            onEdit={openEditTransaction}
            onDuplicate={handleDuplicateForm}
            onRequestDelete={(rec) => setDeleteTarget(rec)}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            user={user}
            syncMode={syncMode}
            isOnline={isOnline}
            syncing={syncing}
            firestoreReachable={firestoreReachable}
            templates={templates}
            txCount={records.length}
            onSignInGoogle={handleSignInGoogle}
            onSignOut={handleSignOut}
            onRefreshSync={() => user && loadCloudData(user.uid)}
            onSeedCloud={handleSeedCloud}
            onDeleteTemplate={(tpl) => setDeleteTplTarget(tpl)}
            onOpenNewTemplate={() => setSaveTplOpen(true)}
            onExportCSV={handleExportCSV}
            onExportJSON={handleExportJSON}
          />
        )}

        {/* Fixed Bottom Tab Navigation on History & Settings views (keeps Input Form uncluttered) */}
        {view !== 'form' && (
          <nav
            aria-label="Navigasi utama"
            className="fixed bottom-0 left-1/2 z-40 w-full max-w-[540px] -translate-x-1/2 bg-[#0D0D0D]/95 backdrop-blur-md border-t border-[#332C1E] pb-safe"
          >
            <div className="grid grid-cols-3 h-16 items-center">
              <button
                type="button"
                onClick={openNewTransaction}
                className="flex h-full flex-col items-center justify-center gap-1 text-[#A9A59B] hover:text-[#F5F5F0] transition-colors"
              >
                <FilePlus2 className="h-5 w-5" />
                <span className="text-[11px] font-medium">Input Baru</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFocusSearch(false);
                  setView('history');
                }}
                className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                  view === 'history' ? 'text-[#D4AF37]' : 'text-[#A9A59B] hover:text-[#F5F5F0]'
                }`}
              >
                <History className="h-5 w-5" />
                <span className="text-[11px] font-bold">Riwayat</span>
              </button>
              <button
                type="button"
                onClick={() => setView('settings')}
                className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                  view === 'settings' ? 'text-[#D4AF37]' : 'text-[#A9A59B] hover:text-[#F5F5F0]'
                }`}
              >
                <Settings className="h-5 w-5" />
                <span className="text-[11px] font-bold">Pengaturan</span>
              </button>
            </div>
          </nav>
        )}

        <WhatsAppShareSheet
          open={shareOpen}
          form={form}
          onClose={() => setShareOpen(false)}
          onCopied={() => notify('success', 'Ringkasan berhasil disalin.')}
        />

        <SaveTemplateModal
          open={saveTplOpen}
          itemCount={form.expenses.length}
          onSave={handleSaveTemplate}
          onClose={() => setSaveTplOpen(false)}
        />

        <ConfirmModal
          open={deleteTarget !== null}
          title="Hapus Transaksi?"
          description={`Transaksi "${deleteTarget?.name ?? ''}" akan dihapus secara permanen.`}
          confirmLabel="Ya, Hapus"
          onConfirm={confirmDeleteTransaction}
          onCancel={() => setDeleteTarget(null)}
        />

        <ConfirmModal
          open={deleteTplTarget !== null}
          title="Hapus Template?"
          description={`Template biaya "${deleteTplTarget?.name ?? ''}" akan dihapus dari daftar.`}
          confirmLabel="Ya, Hapus"
          onConfirm={confirmDeleteTemplate}
          onCancel={() => setDeleteTplTarget(null)}
        />

        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
