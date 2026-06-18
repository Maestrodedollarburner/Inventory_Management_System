import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useDashboardRefresh } from '../hooks/useNotifications';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge, Card, EmptyState, Skeleton } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { FilterBar } from '../components/ui/FilterBar';
import { formatCurrency } from '../utils/formatters';
import type { InventoryItem, Category, Supplier } from '../types';

export const InventoryPage = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showMovement, setShowMovement] = useState<string | null>(null);
  const [filters, setFilters] = useState({ search: '', category: '', lowStock: '' });
  const [form, setForm] = useState({
    name: '', sku: '', barcode: '', description: '', category: '', supplier: '',
    quantity: 0, unitPrice: 0, lowStockThreshold: 10, location: '', unit: 'pcs',
  });
  const [movement, setMovement] = useState({ type: 'in', quantity: 0, reason: '' });

  const fetchItems = useCallback(async () => {
    try {
      const { data } = await api.get('/inventory', { params: filters });
      setItems(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load inventory'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchItems();
    api.get('/inventory/categories').then(({ data }) => setCategories(data.data));
    api.get('/inventory/suppliers').then(({ data }) => setSuppliers(data.data));
  }, [fetchItems]);

  useDashboardRefresh(fetchItems);

  const canManage = user?.role !== 'staff';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory', form);
      toast.success('Item created');
      setShowModal(false);
      fetchItems();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Failed to create item');
    }
  };

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showMovement) return;
    try {
      await api.post(`/inventory/${showMovement}/movements`, movement);
      toast.success('Stock updated');
      setShowMovement(null);
      fetchItems();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Movement failed');
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        badge="Inventory"
        title="Inventory Management"
        subtitle="Track products, stock levels, and suppliers"
        action={
          canManage ? (
            <Button onClick={() => setShowModal(true)}><Plus size={18} /> Add Product</Button>
          ) : undefined
        }
      />

      <Card>
        <FilterBar
          search={filters.search}
          onSearchChange={(v) => setFilters({ ...filters, search: v })}
          searchPlaceholder="Search by name, SKU, barcode..."
        >
          <Select
            options={[{ value: '', label: 'All Categories' }, ...categories.map((c) => ({ value: c._id, label: c.name }))]}
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          />
          <Select
            options={[{ value: '', label: 'All Stock' }, { value: 'true', label: 'Low Stock Only' }]}
            value={filters.lowStock}
            onChange={(e) => setFilters({ ...filters, lowStock: e.target.value })}
          />
        </FilterBar>

        <div className="mt-6">
        {loading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={<AlertTriangle size={28} />} title="No items found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full text-sm">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isLow = item.quantity <= item.lowStockThreshold;
                  return (
                    <tr key={item._id}>
                      <td>
                        <Link to={`/inventory/${item._id}`} className="font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400">{item.name}</Link>
                      </td>
                      <td><span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs dark:bg-slate-800">{item.sku}</span></td>
                      <td className="text-slate-600 dark:text-slate-400">{item.category?.name || '-'}</td>
                      <td className="font-medium">{item.quantity} <span className="text-slate-400">{item.unit}</span></td>
                      <td className="font-medium text-slate-700 dark:text-slate-300">{formatCurrency(item.unitPrice)}</td>
                      <td>{isLow ? <Badge variant="danger">Low Stock</Badge> : <Badge variant="success">In Stock</Badge>}</td>
                      <td>
                        <div className="flex gap-3">
                          <Link to={`/inventory/${item._id}`} className="text-xs font-semibold text-violet-600 hover:text-violet-500">View</Link>
                          {canManage && (
                            <button onClick={() => setShowMovement(item._id)} className="text-xs font-semibold text-amber-600 hover:text-amber-500">Stock</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </Card>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Add Product" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} required />
            <Input label="Barcode" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
            <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <Select label="Category" options={[{ value: '', label: 'None' }, ...categories.map((c) => ({ value: c._id, label: c.name }))]} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <Select label="Supplier" options={[{ value: '', label: 'None' }, ...suppliers.map((s) => ({ value: s._id, label: s.name }))]} value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
            <Input label="Quantity" type="number" min={0} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
            <Input label="Unit Price" type="number" min={0} step="0.01" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} />
            <Input label="Low Stock Threshold" type="number" min={0} value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })} />
          </div>
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">Add Product</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!showMovement} onClose={() => setShowMovement(null)} title="Record Stock Movement">
        <form onSubmit={handleMovement} className="space-y-4">
          <Select label="Type" options={[
            { value: 'in', label: 'Stock In' }, { value: 'out', label: 'Stock Out' }, { value: 'adjustment', label: 'Adjustment' },
          ]} value={movement.type} onChange={(e) => setMovement({ ...movement, type: e.target.value })} />
          <Input label="Quantity" type="number" min={0} value={movement.quantity} onChange={(e) => setMovement({ ...movement, quantity: Number(e.target.value) })} required />
          <Input label="Reason" value={movement.reason} onChange={(e) => setMovement({ ...movement, reason: e.target.value })} />
          <Button type="submit" className="w-full">Record Movement</Button>
        </form>
      </Modal>
    </div>
  );
};
