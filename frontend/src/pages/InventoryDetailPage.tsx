import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Package, History } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { Card, Badge, SectionTitle, Skeleton } from '../components/ui/Card';
import { formatCurrency, formatDate } from '../utils/formatters';
import type { InventoryItem, StockMovement } from '../types';

const InfoItem = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="rounded-xl border border-slate-200/60 bg-slate-50/50 p-4 dark:border-white/6 dark:bg-white/3">
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{value}</p>
  </div>
);

export const InventoryDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<InventoryItem | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  useEffect(() => {
    api.get(`/inventory/${id}`)
      .then(({ data }) => {
        setItem(data.data.item);
        setMovements(data.data.movements);
      })
      .catch(() => {
        toast.error('Item not found');
        navigate('/inventory');
      });
  }, [id, navigate]);

  if (!item) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  const isLow = item.quantity <= item.lowStockThreshold;

  return (
    <div className="space-y-8">
      <Link to="/inventory" className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-violet-600 dark:hover:bg-white/5">
        <ArrowLeft size={16} /> Back to Inventory
      </Link>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">{item.name}</h1>
          <span className="mt-2 inline-block rounded-lg bg-slate-100 px-3 py-1 font-mono text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-400">{item.sku}</span>
        </div>
        {isLow ? <Badge variant="danger">Low Stock</Badge> : <Badge variant="success">In Stock</Badge>}
      </motion.div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <InfoItem label="Quantity" value={`${item.quantity} ${item.unit}`} />
        <InfoItem label="Unit Price" value={formatCurrency(item.unitPrice)} />
        <InfoItem label="Total Value" value={formatCurrency(item.quantity * item.unitPrice)} />
        <InfoItem label="Threshold" value={item.lowStockThreshold} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle icon={<Package size={16} />} title="Product Details" />
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoItem label="Barcode" value={item.barcode || '-'} />
            <InfoItem label="Category" value={item.category?.name || '-'} />
            <InfoItem label="Supplier" value={item.supplier?.name || '-'} />
            <InfoItem label="Location" value={item.location || '-'} />
          </div>
          {item.description && (
            <p className="mt-4 rounded-xl bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-600 dark:bg-white/3 dark:text-slate-300">{item.description}</p>
          )}
        </Card>

        {item.image && (
          <Card>
            <img src={item.image} alt={item.name} className="w-full rounded-xl object-cover" />
          </Card>
        )}
      </div>

      <Card>
        <SectionTitle icon={<History size={16} />} title="Stock Movement History" subtitle={`${movements.length} records`} />
        {movements.length === 0 ? (
          <p className="text-sm text-slate-500">No movements recorded yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full text-sm">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Qty</th>
                  <th>Before</th>
                  <th>After</th>
                  <th>By</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m._id}>
                    <td className="text-slate-500">{formatDate(m.createdAt)}</td>
                    <td><Badge variant={m.type === 'in' ? 'success' : m.type === 'out' ? 'danger' : 'warning'}>{m.type}</Badge></td>
                    <td className="font-medium">{m.quantity}</td>
                    <td>{m.previousQuantity}</td>
                    <td className="font-semibold">{m.newQuantity}</td>
                    <td>{m.performedBy?.name}</td>
                    <td className="text-slate-500">{m.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
