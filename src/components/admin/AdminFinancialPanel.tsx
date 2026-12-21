import React, { useMemo, useState } from 'react';
import { Download, Edit3, FileText, IndianRupee, Plus, Trash2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../lib/format';
import {
  FinancialPaymentStatus,
  FinancialTransaction,
  FinancialTransactionType,
} from '../../types';

const TX_TYPES: FinancialTransactionType[] = [
  'Property Sale',
  'Rental Agreement',
  'Booking Amount',
  'Commission',
  'Business Expense',
];

const PAYMENT_STATUSES: FinancialPaymentStatus[] = ['Paid', 'Partial', 'Pending', 'Refunded'];

export const AdminFinancialPanel: React.FC<{
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | undefined>>
  ) => void;
}> = ({ onExportCsv }) => {
  const {
    financialTransactions,
    properties,
    cities,
    isSuperAdmin,
    saveFinancialTransaction,
    deleteFinancialTransaction,
  } = useApp();

  const [typeFilter, setTypeFilter] = useState<'All' | FinancialTransactionType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | FinancialPaymentStatus>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinancialTransaction | null>(null);

  const [transactionType, setTransactionType] = useState<FinancialTransactionType>('Property Sale');
  const [propertyId, setPropertyId] = useState('');
  const [propertyTitle, setPropertyTitle] = useState('');
  const [city, setCity] = useState('Indore');
  const [clientName, setClientName] = useState('');
  const [dealValueInr, setDealValueInr] = useState('0');
  const [commissionRatePct, setCommissionRatePct] = useState('2');
  const [commissionAmountInr, setCommissionAmountInr] = useState('0');
  const [bookingAmountInr, setBookingAmountInr] = useState('0');
  const [paidAmountInr, setPaidAmountInr] = useState('0');
  const [pendingAmountInr, setPendingAmountInr] = useState('0');
  const [expenseAmountInr, setExpenseAmountInr] = useState('0');
  const [paymentStatus, setPaymentStatus] = useState<FinancialPaymentStatus>('Paid');
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().slice(0, 10));
  const [agreementPeriod, setAgreementPeriod] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Compute all financial KPIs strictly from real stored transactions
  const ledgerSummary = useMemo(() => {
    let totalSalesValue = 0;
    let totalRentalValue = 0;
    let totalCommission = 0;
    let totalBookingAmount = 0;
    let totalPaid = 0;
    let totalPending = 0;
    let totalExpenses = 0;

    for (const tx of financialTransactions) {
      if (tx.transactionType === 'Property Sale') totalSalesValue += tx.dealValueInr || 0;
      if (tx.transactionType === 'Rental Agreement') totalRentalValue += tx.dealValueInr || 0;
      if (tx.transactionType === 'Booking Amount') totalBookingAmount += tx.bookingAmountInr || tx.paidAmountInr || 0;
      if (tx.transactionType === 'Business Expense') {
        totalExpenses += tx.expenseAmountInr || tx.paidAmountInr || 0;
      } else {
        totalPaid += tx.paidAmountInr || 0;
        totalPending += tx.pendingAmountInr || 0;
        totalCommission += tx.commissionAmountInr || 0;
      }
    }

    const netProfitLoss = totalPaid - totalExpenses;
    return {
      totalSalesValue,
      totalRentalValue,
      totalCommission,
      totalBookingAmount,
      totalPaid,
      totalPending,
      totalExpenses,
      netProfitLoss,
    };
  }, [financialTransactions]);

  const filtered = useMemo(
    () =>
      financialTransactions.filter((tx) => {
        if (typeFilter !== 'All' && tx.transactionType !== typeFilter) return false;
        if (statusFilter !== 'All' && tx.paymentStatus !== statusFilter) return false;
        return true;
      }),
    [financialTransactions, typeFilter, statusFilter]
  );

  const openNewForm = () => {
    setEditingTx(null);
    setTransactionType('Property Sale');
    setPropertyId('');
    setPropertyTitle('');
    setCity('Indore');
    setClientName('');
    setDealValueInr('0');
    setCommissionRatePct('2');
    setCommissionAmountInr('0');
    setBookingAmountInr('0');
    setPaidAmountInr('0');
    setPendingAmountInr('0');
    setExpenseAmountInr('0');
    setPaymentStatus('Paid');
    setTransactionDate(new Date().toISOString().slice(0, 10));
    setAgreementPeriod('');
    setNotes('');
    setFormOpen(true);
  };

  const openEditForm = (tx: FinancialTransaction) => {
    setEditingTx(tx);
    setTransactionType(tx.transactionType);
    setPropertyId(tx.propertyId || '');
    setPropertyTitle(tx.propertyTitle || '');
    setCity(tx.city || 'Indore');
    setClientName(tx.clientName || '');
    setDealValueInr(String(tx.dealValueInr || 0));
    setCommissionRatePct(String(tx.commissionRatePct || 0));
    setCommissionAmountInr(String(tx.commissionAmountInr || 0));
    setBookingAmountInr(String(tx.bookingAmountInr || 0));
    setPaidAmountInr(String(tx.paidAmountInr || 0));
    setPendingAmountInr(String(tx.pendingAmountInr || 0));
    setExpenseAmountInr(String(tx.expenseAmountInr || 0));
    setPaymentStatus(tx.paymentStatus);
    setTransactionDate(tx.transactionDate || new Date().toISOString().slice(0, 10));
    setAgreementPeriod(tx.agreementPeriod || '');
    setNotes(tx.notes || '');
    setFormOpen(true);
  };

  const handleDealValueChange = (val: string) => {
    setDealValueInr(val);
    const dv = Number(val) || 0;
    const rate = Number(commissionRatePct) || 0;
    if (transactionType !== 'Business Expense' && dv > 0 && rate > 0) {
      setCommissionAmountInr(String(Math.round((dv * rate) / 100)));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;
    setSaving(true);
    try {
      const matchedProp = properties.find((p) => p.id === propertyId);
      await saveFinancialTransaction(
        {
          transactionType,
          propertyId,
          propertyTitle: matchedProp?.title || propertyTitle.trim() || 'Advisory Transaction',
          city: matchedProp?.city || city,
          clientName: clientName.trim(),
          dealValueInr: Number(dealValueInr) || 0,
          commissionRatePct: Number(commissionRatePct) || 0,
          commissionAmountInr: Number(commissionAmountInr) || 0,
          bookingAmountInr: Number(bookingAmountInr) || 0,
          paidAmountInr: Number(paidAmountInr) || 0,
          pendingAmountInr: Number(pendingAmountInr) || 0,
          expenseAmountInr: Number(expenseAmountInr) || 0,
          paymentStatus,
          transactionDate,
          agreementPeriod: agreementPeriod.trim(),
          notes: notes.trim(),
        },
        editingTx?.id
      );
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleExportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('AURELIA ESTATES — Financial & Sales Ledger Report', 14, 18);
    doc.setFontSize(10);
    doc.text(`Director: Arun Khandelwal (+91 9770015586) · Generated: ${new Date().toISOString().slice(0, 10)}`, 14, 25);

    doc.setFontSize(11);
    doc.text(`Total Sales Volume: INR ${ledgerSummary.totalSalesValue.toLocaleString('en-IN')}`, 14, 36);
    doc.text(`Total Rental Volume: INR ${ledgerSummary.totalRentalValue.toLocaleString('en-IN')}`, 14, 42);
    doc.text(`Total Commission Recorded: INR ${ledgerSummary.totalCommission.toLocaleString('en-IN')}`, 14, 48);
    doc.text(`Paid Receipts: INR ${ledgerSummary.totalPaid.toLocaleString('en-IN')} | Pending: INR ${ledgerSummary.totalPending.toLocaleString('en-IN')}`, 14, 54);
    doc.text(`Business Expenses: INR ${ledgerSummary.totalExpenses.toLocaleString('en-IN')} | Net P&L: INR ${ledgerSummary.netProfitLoss.toLocaleString('en-IN')}`, 14, 60);

    let y = 72;
    doc.setFontSize(9);
    for (const tx of filtered.slice(0, 35)) {
      if (y > 275) {
        doc.addPage();
        y = 18;
      }
      const line = `${tx.transactionDate} | ${tx.transactionType} | ${tx.clientName} | ${tx.city} | Paid: INR ${tx.paidAmountInr.toLocaleString('en-IN')} | ${tx.paymentStatus}`;
      doc.text(line.slice(0, 105), 14, y);
      y += 6;
    }

    doc.save(`aurelia_financial_report_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="bg-white border border-[#E9E7E2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl">Sales &amp; Financial Ledger ({financialTransactions.length})</h2>
          <p className="text-xs text-[#5C5C5C] mt-1">
            Restricted to Super Admin &amp; Accountant. All revenue, commissions, pending receivables, and net P&amp;L are computed strictly from saved records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openNewForm}
            className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#C6A66B]" />
            Record Transaction
          </button>
          <button
            type="button"
            onClick={() =>
              onExportCsv(
                `aurelia_financial_ledger_${new Date().toISOString().slice(0, 10)}.csv`,
                [
                  'Date',
                  'Type',
                  'Client',
                  'Property',
                  'City',
                  'Deal Value',
                  'Commission %',
                  'Commission INR',
                  'Booking INR',
                  'Paid INR',
                  'Pending INR',
                  'Expense INR',
                  'Status',
                  'Agreement Period',
                  'Notes',
                ],
                filtered.map((tx) => [
                  tx.transactionDate,
                  tx.transactionType,
                  tx.clientName,
                  tx.propertyTitle,
                  tx.city,
                  tx.dealValueInr,
                  tx.commissionRatePct,
                  tx.commissionAmountInr,
                  tx.bookingAmountInr,
                  tx.paidAmountInr,
                  tx.pendingAmountInr,
                  tx.expenseAmountInr,
                  tx.paymentStatus,
                  tx.agreementPeriod,
                  tx.notes,
                ])
              )
            }
            className="px-3.5 py-2 border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717]"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="px-3.5 py-2 border border-[#171717] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#171717] hover:text-white"
          >
            <FileText className="w-3.5 h-3.5" /> PDF Report
          </button>
        </div>
      </div>

      {/* Financial KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Sales Volume', value: formatINR(ledgerSummary.totalSalesValue) },
          { label: 'Rental Agreement Value', value: formatINR(ledgerSummary.totalRentalValue) },
          { label: 'Commission Earned', value: formatINR(ledgerSummary.totalCommission) },
          { label: 'Booking Amounts', value: formatINR(ledgerSummary.totalBookingAmount) },
          { label: 'Completed / Paid Receipts', value: formatINR(ledgerSummary.totalPaid) },
          { label: 'Pending Receivables', value: formatINR(ledgerSummary.totalPending) },
          { label: 'Business Expenses', value: formatINR(ledgerSummary.totalExpenses) },
          { label: 'Net Profit / Loss', value: formatINR(ledgerSummary.netProfitLoss) },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#E9E7E2] p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#737373] inline-flex items-center gap-1">
              <IndianRupee className="w-3 h-3 text-[#A6864C]" /> {card.label}
            </p>
            <p className="mt-1.5 font-serif text-2xl tabular-nums text-[#171717]">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Add / Edit Transaction Form */}
      {formOpen && (
        <form onSubmit={handleSave} className="bg-white border border-[#C6A66B] p-6 space-y-4 text-sm">
          <div className="flex items-center justify-between border-b border-[#E9E7E2] pb-3">
            <h3 className="font-serif text-xl">
              {editingTx ? 'Edit Financial Transaction' : 'Record New Financial Transaction'}
            </h3>
            <button type="button" onClick={() => setFormOpen(false)} className="text-xs text-[#666666]">
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#525252] mb-1">Transaction Type *</label>
              <select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value as FinancialTransactionType)}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
              >
                {TX_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Client / Payee Name *</label>
              <input required type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Date *</label>
              <input required type="date" value={transactionDate} onChange={(e) => setTransactionDate(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Linked Property (Optional)</label>
              <select
                value={propertyId}
                onChange={(e) => {
                  setPropertyId(e.target.value);
                  const found = properties.find((p) => p.id === e.target.value);
                  if (found) {
                    setPropertyTitle(found.title);
                    setCity(found.city);
                  }
                }}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
              >
                <option value="">General / Unlinked</option>
                {properties.slice(0, 80).map((p) => (
                  <option key={p.id} value={p.id}>{p.title} ({p.city})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Custom Title / Description</label>
              <input type="text" value={propertyTitle} onChange={(e) => setPropertyTitle(e.target.value)} placeholder="e.g. Office Suite Lease or Marketing Spend" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">City</label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]">
                {cities.map((c) => (
                  <option key={c.slug} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Deal Value (INR ₹)</label>
              <input type="number" min={0} value={dealValueInr} onChange={(e) => handleDealValueChange(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Commission %</label>
              <input type="number" min={0} max={100} step="0.1" value={commissionRatePct} onChange={(e) => setCommissionRatePct(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Commission Amount (INR ₹)</label>
              <input type="number" min={0} value={commissionAmountInr} onChange={(e) => setCommissionAmountInr(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Booking Amount (INR ₹)</label>
              <input type="number" min={0} value={bookingAmountInr} onChange={(e) => setBookingAmountInr(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Paid / Received (INR ₹)</label>
              <input type="number" min={0} value={paidAmountInr} onChange={(e) => setPaidAmountInr(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Pending Balance (INR ₹)</label>
              <input type="number" min={0} value={pendingAmountInr} onChange={(e) => setPendingAmountInr(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Expense Amount (INR ₹)</label>
              <input type="number" min={0} value={expenseAmountInr} onChange={(e) => setExpenseAmountInr(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Payment Status</label>
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as FinancialPaymentStatus)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]">
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Agreement Period (if Lease)</label>
              <input type="text" value={agreementPeriod} onChange={(e) => setAgreementPeriod(e.target.value)} placeholder="e.g. 36 Months (11+11+14)" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs text-[#525252] mb-1">Notes</label>
              <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 border border-[#E9E7E2] text-xs">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 bg-[#171717] text-white text-xs font-semibold uppercase tracking-[0.12em]">
              {saving ? 'Saving...' : 'Save Transaction'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="bg-white border border-[#E9E7E2] p-4 flex flex-wrap gap-3">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'All' | FinancialTransactionType)}
          className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
        >
          <option value="All">All Transaction Types</option>
          {TX_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | FinancialPaymentStatus)}
          className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
        >
          <option value="All">All Payment Statuses</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Ledger List */}
      <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5C5C5C]">
            No financial records saved yet. Record your first property sale, rental agreement, booking, commission, or expense above.
          </div>
        ) : (
          filtered.map((tx) => (
            <div key={tx.id} className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-[#A6864C]">
                  {tx.transactionDate} · {tx.transactionType} · {tx.city} · {tx.paymentStatus}
                </p>
                <p className="font-serif text-xl text-[#171717]">
                  {tx.clientName} — {tx.propertyTitle}
                </p>
                <p className="text-xs text-[#5C5C5C] font-mono tabular-nums">
                  {tx.dealValueInr > 0 && `Deal: ${formatINR(tx.dealValueInr)} · `}
                  {tx.commissionAmountInr > 0 && `Commission (${tx.commissionRatePct}%): ${formatINR(tx.commissionAmountInr)} · `}
                  {tx.paidAmountInr > 0 && `Paid: ${formatINR(tx.paidAmountInr)} · `}
                  {tx.pendingAmountInr > 0 && `Pending: ${formatINR(tx.pendingAmountInr)} · `}
                  {tx.expenseAmountInr > 0 && `Expense: ${formatINR(tx.expenseAmountInr)}`}
                </p>
                {tx.notes && <p className="text-xs text-[#525252]">{tx.notes}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditForm(tx)}
                  className="px-3 py-1.5 border border-[#E9E7E2] text-xs inline-flex items-center gap-1 hover:border-[#171717]"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => void deleteFinancialTransaction(tx.id)}
                    className="p-2 text-red-700 border border-[#E9E7E2] hover:bg-red-50"
                    aria-label={`Delete transaction ${tx.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
