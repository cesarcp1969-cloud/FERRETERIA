'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Loader2,
  CheckCircle2,
  XCircle,
  FileText,
  Eye,
  AlertTriangle,
  Package,
  X,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAppStore } from '@/lib/store';
import { formatCurrency, formatDate, formatOrderStatus } from '@/lib/helpers';
import { OrderDetail } from './order-detail';
import type { Product, Client, Order, Category, Warehouse } from '@/lib/types';

interface CartItem {
  product: Product;
  quantity: number;
  discount: number;
}

// =====================
// POS Terminal Component
// =====================
function POSTerminal() {
  const { toast } = useToast();
  const { currentUser } = useAppStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('all');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingClients, setLoadingClients] = useState(false);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const params = new URLSearchParams();
      if (productSearch) params.set('search', productSearch);
      if (selectedCategory !== 'all') params.set('categoryId', selectedCategory);
      const res = await fetch(`/api/products?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch {
      // silent
    } finally {
      setLoadingProducts(false);
    }
  }, [productSearch, selectedCategory]);

  // Fetch categories and warehouses
  useEffect(() => {
    fetch('/api/categories')
      .then((res) => res.ok ? res.json() : [])
      .then((data) => setCategories(data))
      .catch(() => {});

    fetch('/api/warehouses')
      .then((res) => res.ok ? res.json() : [])
      .then((data) => setWarehouses(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Search clients
  useEffect(() => {
    if (clientSearch.length < 2) {
      setClients([]);
      return;
    }
    setLoadingClients(true);
    const timer = setTimeout(() => {
      fetch(`/api/clients?search=${encodeURIComponent(clientSearch)}`)
        .then((res) => res.ok ? res.json() : [])
        .then((data) => {
          setClients(data);
          setClientDropdownOpen(true);
        })
        .catch(() => {})
        .finally(() => setLoadingClients(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [clientSearch]);

  // Helper to get stock for a product (global or by warehouse)
  const getProductStock = (product: Product) => {
    if (selectedWarehouseId === 'all') return product.stock;
    const ws = product.warehouseStocks?.find(w => w.warehouseId === selectedWarehouseId);
    return ws ? ws.stock : 0;
  };

  // Add product to cart
  const addToCart = (product: Product) => {
    const availableStock = getProductStock(product);
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= availableStock) return prev;
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      if (availableStock <= 0) return prev;
      return [...prev, { product, quantity: 1, discount: 0 }];
    });
  };

  // Update cart item quantity
  const updateQuantity = (productId: string, newQty: number) => {
    if (newQty <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: newQty } : item
      )
    );
  };

  // Update discount
  const updateDiscount = (productId: string, discount: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, discount } : item
      )
    );
  };

  // Remove from cart
  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  // Calculate totals
  const calcItemSubtotal = (item: CartItem) =>
    item.product.salePrice * item.quantity - item.discount;
  const calcItemTax = (item: CartItem) => calcItemSubtotal(item) * 0.12;
  const calcItemTotal = (item: CartItem) =>
    calcItemSubtotal(item) + calcItemTax(item);

  const subtotal = cart.reduce((sum, item) => sum + calcItemSubtotal(item), 0);
  const tax = cart.reduce((sum, item) => sum + calcItemTax(item), 0);
  const total = subtotal + tax;

  // Submit order
  const handleSubmit = async () => {
    if (!selectedClient) {
      toast({ title: 'Error', description: 'Seleccione un cliente', variant: 'destructive' });
      return;
    }
    if (cart.length === 0) {
      toast({ title: 'Error', description: 'Agregue al menos un producto', variant: 'destructive' });
      return;
    }

    // Validate stock
    const stockIssue = cart.find((item) => {
      const availableStock = getProductStock(item.product);
      return item.quantity > availableStock;
    });

    if (stockIssue) {
      const availableStock = getProductStock(stockIssue.product);
      toast({
        title: 'Stock insuficiente',
        description: `${stockIssue.product.name}: stock disponible ${availableStock}`,
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: selectedClient.id,
          userId: currentUser?.id || '',
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
            discount: item.discount,
          })),
          notes: notes || undefined,
          warehouseId: selectedWarehouseId !== 'all' ? selectedWarehouseId : undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al crear el pedido');
      }

      const order = await res.json();
      toast({
        title: 'Venta registrada',
        description: `Pedido #${order.orderNumber} creado exitosamente`,
      });

      // Clear cart
      setCart([]);
      setNotes('');
      setSelectedClient(null);
      setClientSearch('');
      fetchProducts(); // Refresh products to update stock
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Error al registrar la venta',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      {/* Left panel - Product selection */}
      <div className="flex-1 flex flex-col min-w-0">
        <Card className="flex-1 flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5" />
              Productos
            </CardTitle>
            <div className="flex flex-col sm:flex-row gap-2 mt-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar producto..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={selectedWarehouseId} onValueChange={setSelectedWarehouseId}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Bodega" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Stock Global</SelectItem>
                  {warehouses.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-2">
            {loadingProducts ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : products.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                No se encontraron productos
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {products.map((product) => {
                  const inCart = cart.find((item) => item.product.id === product.id);
                  return (
                    <button
                      key={product.id}
                      onClick={() => addToCart(product)}
                      disabled={product.stock <= 0 && !inCart}
                      className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent/50 disabled:opacity-50 disabled:cursor-not-allowed ${
                        inCart ? 'border-emerald-300 bg-emerald-50/50 dark:border-emerald-700 dark:bg-emerald-950/20' : ''
                      }`}
                    >
                      {/* Product image */}
                      <div className="h-12 w-12 shrink-0 rounded-md border overflow-hidden bg-muted/30">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Package className="h-5 w-5 text-muted-foreground/40" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.sku}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(product.salePrice)}
                          </span>
                          <Badge
                            variant={getProductStock(product) <= product.minStock ? 'destructive' : 'secondary'}
                            className="text-[10px] px-1.5 py-0"
                          >
                            {selectedWarehouseId === 'all' ? 'Total: ' : 'Bodega: '} {getProductStock(product)}
                          </Badge>
                        </div>
                      </div>
                      {inCart ? (
                        <Badge className="bg-emerald-600 text-white shrink-0">
                          {inCart.quantity}
                        </Badge>
                      ) : (
                        <Plus className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right panel - Current order */}
      <div className="w-full lg:w-[440px] flex flex-col">
        <Card className="flex-1 flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Pedido Actual
            </CardTitle>
            {/* Client selector */}
            <div className="relative mt-2">
              <Label className="text-xs text-muted-foreground mb-1 block">Cliente</Label>
              {selectedClient ? (
                <div className="flex items-center justify-between rounded-md border px-3 py-2 bg-muted/30">
                  <div>
                    <p className="text-sm font-medium">{selectedClient.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedClient.documentType.toUpperCase()}: {selectedClient.documentNumber}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedClient(null);
                      setClientSearch('');
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Input
                    placeholder="Buscar cliente por nombre o documento..."
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                  />
                  {clientDropdownOpen && clients.length > 0 && (
                    <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-lg max-h-48 overflow-y-auto">
                      {clients.map((client) => (
                        <button
                          key={client.id}
                          className="w-full text-left px-3 py-2 hover:bg-accent text-sm transition-colors"
                          onClick={() => {
                            setSelectedClient(client);
                            setClientDropdownOpen(false);
                            setClientSearch('');
                            setClients([]);
                          }}
                        >
                          <p className="font-medium">{client.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {client.documentType.toUpperCase()}: {client.documentNumber}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                  {loadingClients && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col gap-3 overflow-hidden p-3">
            {/* Cart items */}
            {cart.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
                Agregue productos al pedido
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2">
                {cart.map((item) => {
                  const itemSubtotal = calcItemSubtotal(item);
                  const itemTax = calcItemTax(item);
                  const itemTotal = calcItemTotal(item);
                  const stockWarning = item.quantity > item.product.stock;

                  return (
                    <div
                      key={item.product.id}
                      className={`rounded-lg border p-3 transition-colors ${
                        stockWarning ? 'border-red-300 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{item.product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatCurrency(item.product.salePrice)} × {item.quantity}
                            {item.discount > 0 && ` - Desc: ${formatCurrency(item.discount)}`}
                          </p>
                          {stockWarning && (
                            <div className="flex items-center gap-1 mt-1 text-red-600 dark:text-red-400">
                              <AlertTriangle className="h-3 w-3" />
                              <span className="text-xs">Stock disponible: {getProductStock(item.product)}</span>
                            </div>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive h-6 w-6 p-0 shrink-0"
                          onClick={() => removeFromCart(item.product.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-2 mt-2">
                        {/* Quantity control */}
                        <div className="flex items-center border rounded-md">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <Input
                            type="number"
                            min={1}
                            max={getProductStock(item.product)}
                            value={item.quantity}
                            onChange={(e) =>
                              updateQuantity(item.product.id, parseInt(e.target.value) || 1)
                            }
                            className="h-7 w-12 text-center text-sm border-0 p-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>

                        {/* Discount */}
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-muted-foreground">Desc:</span>
                          <Input
                            type="number"
                            min={0}
                            step={0.01}
                            value={item.discount}
                            onChange={(e) =>
                              updateDiscount(item.product.id, parseFloat(e.target.value) || 0)
                            }
                            className="h-7 w-16 text-sm text-center border rounded-md p-1 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          />
                        </div>

                        {/* Item total */}
                        <div className="ml-auto text-right">
                          <p className="text-sm font-semibold">{formatCurrency(itemTotal)}</p>
                          <p className="text-[10px] text-muted-foreground">
                            Sub: {formatCurrency(itemSubtotal)} + IVA: {formatCurrency(itemTax)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Notes */}
            {cart.length > 0 && (
              <Textarea
                placeholder="Notas del pedido (opcional)..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="resize-none h-16 text-sm"
              />
            )}

            {/* Totals */}
            {cart.length > 0 && (
              <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">IVA (12%):</span>
                  <span>{formatCurrency(tax)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total:</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>
            )}

            {/* Submit */}
            {cart.length > 0 && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="w-full bg-emerald-600 hover:bg-emerald-700 h-11 text-base"
                      onClick={handleSubmit}
                      disabled={submitting || !selectedClient}
                    >
                      {submitting ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-5 w-5" />
                      )}
                      Registrar Venta
                    </Button>
                  </TooltipTrigger>
                  {!selectedClient && (
                    <TooltipContent>
                      Seleccione un cliente primero
                    </TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// =====================
// Sales History Component
// =====================
function SalesHistory() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const res = await fetch(`/api/orders?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [statusFilter, startDate, endDate]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleViewDetail = async (orderId: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedOrder(data);
        setDetailOpen(true);
      }
    } catch {
      toast({ title: 'Error', description: 'No se pudo cargar el detalle', variant: 'destructive' });
    }
  };

  const handleConfirm = async (orderId: string) => {
    setActionLoading(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'confirmed' }),
      });
      if (!res.ok) throw new Error('Error al confirmar');
      toast({ title: 'Pedido confirmado' });
      fetchOrders();
      setDetailOpen(false);
    } catch {
      toast({ title: 'Error', description: 'No se pudo confirmar el pedido', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (orderId: string) => {
    setActionLoading(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      if (!res.ok) throw new Error('Error al cancelar');
      toast({ title: 'Pedido cancelado', description: 'El stock ha sido restaurado' });
      fetchOrders();
      setDetailOpen(false);
    } catch {
      toast({ title: 'Error', description: 'No se pudo cancelar el pedido', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleGenerateInvoice = (_orderId: string) => {
    // Navigate to billing module
    const { setActiveModule } = useAppStore.getState();
    setActiveModule('billing');
    toast({
      title: 'Generar Factura',
      description: 'Seleccione el pedido en el módulo de Facturación para generar la factura',
    });
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pending">Pendiente</SelectItem>
                <SelectItem value="confirmed">Confirmada</SelectItem>
                <SelectItem value="invoiced">Facturada</SelectItem>
                <SelectItem value="cancelled">Cancelada</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full sm:w-40"
                placeholder="Fecha inicio"
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full sm:w-40"
                placeholder="Fecha fin"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Orders table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : orders.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-muted-foreground">
              No se encontraron pedidos
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead># Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="text-center">Items</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead className="text-right">IVA</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const statusInfo = formatOrderStatus(order.status);
                    return (
                      <TableRow
                        key={order.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleViewDetail(order.id)}
                      >
                        <TableCell className="font-medium">
                          #{order.orderNumber}
                        </TableCell>
                        <TableCell>
                          {order.client?.name || '-'}
                        </TableCell>
                        <TableCell className="text-center">
                          {order.items?.length || 0}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(order.subtotal)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(order.tax)}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(order.total)}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusInfo.color}>
                            {statusInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(order.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                            {order.status === 'pending' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-emerald-600 hover:text-emerald-700"
                                onClick={() => handleConfirm(order.id)}
                                disabled={actionLoading === order.id}
                              >
                                {actionLoading === order.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            )}
                            {(order.status === 'pending' || order.status === 'confirmed') && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-destructive hover:text-destructive"
                                onClick={() => handleCancel(order.id)}
                                disabled={actionLoading === order.id}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7"
                              onClick={() => handleViewDetail(order.id)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Detail Dialog */}
      <OrderDetail
        order={selectedOrder}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        onGenerateInvoice={handleGenerateInvoice}
        actionLoading={actionLoading}
      />
    </div>
  );
}

// =====================
// Main Sales View
// =====================
export function SalesView() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Ventas</h2>
        <p className="text-muted-foreground">Gestión de ventas y pedidos</p>
      </div>

      <Tabs defaultValue="pos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pos" className="gap-1.5">
            <ShoppingCart className="h-4 w-4" />
            Nueva Venta
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5">
            <FileText className="h-4 w-4" />
            Historial de Ventas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pos">
          <POSTerminal />
        </TabsContent>

        <TabsContent value="history">
          <SalesHistory />
        </TabsContent>
      </Tabs>
    </div>
  );
}
