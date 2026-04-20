'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  MoreHorizontal,
  Package,
  Tags,
  ArrowUpDown,
  Filter,
  Loader2,
  ArrowRightLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Product, Category, StockMovement } from '@/lib/types';
import { ProductForm } from './product-form';
import { CategoryForm } from './category-form';
import { StockAdjustmentForm } from './stock-adjustment-form';

const formatCurrency = (amount: number) => '$' + amount.toFixed(2);
const formatDate = (date: string) => new Date(date).toLocaleDateString('es-EC');
const formatDateTime = (date: string) =>
  new Date(date).toLocaleDateString('es-EC', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const movementTypeConfig: Record<string, { label: string; className: string }> = {
  entry: { label: 'Entrada', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200' },
  exit: { label: 'Salida', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200' },
  adjustment: { label: 'Ajuste', className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200' },
};

export function InventoryView() {
  // Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Stock movements state
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [movementTypeFilter, setMovementTypeFilter] = useState('');
  const [movementDateFrom, setMovementDateFrom] = useState('');
  const [movementDateTo, setMovementDateTo] = useState('');
  const [loadingMovements, setLoadingMovements] = useState(false);

  // Dialogs
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [stockAdjustmentOpen, setStockAdjustmentOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<{ type: 'product' | 'category'; id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Pagination for products
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const fetchProducts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (categoryFilter) params.set('categoryId', categoryFilter);
      if (lowStockFilter) params.set('lowStock', 'true');

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setProducts(data);
    } catch {
      toast.error('Error al cargar productos');
    } finally {
      setLoadingProducts(false);
    }
  }, [searchQuery, categoryFilter, lowStockFilter]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/categories');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCategories(data);
    } catch {
      toast.error('Error al cargar categorías');
    }
  }, []);

  const fetchMovements = useCallback(async () => {
    setLoadingMovements(true);
    try {
      const params = new URLSearchParams();
      if (movementTypeFilter) params.set('type', movementTypeFilter);
      if (movementDateFrom) params.set('dateFrom', movementDateFrom);
      if (movementDateTo) params.set('dateTo', movementDateTo);

      const res = await fetch(`/api/stock?${params.toString()}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMovements(data);
    } catch {
      toast.error('Error al cargar movimientos');
    } finally {
      setLoadingMovements(false);
    }
  }, [movementTypeFilter, movementDateFrom, movementDateTo]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  const handleDelete = async () => {
    if (!deletingItem) return;
    setDeleteLoading(true);
    try {
      const endpoint = deletingItem.type === 'product'
        ? `/api/products/${deletingItem.id}`
        : `/api/categories/${deletingItem.id}`;

      const res = await fetch(endpoint, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || 'Error al eliminar');
        return;
      }

      toast.success(
        deletingItem.type === 'product' ? 'Producto eliminado' : 'Categoría eliminada'
      );
      setDeleteDialogOpen(false);
      setDeletingItem(null);
      if (deletingItem.type === 'product') {
        fetchProducts();
      } else {
        fetchCategories();
      }
    } catch {
      toast.error('Error de conexión');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Pagination calculation
  const totalPages = Math.ceil(products.length / itemsPerPage);
  const paginatedProducts = products.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventario</h1>
          <p className="text-muted-foreground">
            Gestión de productos, categorías y stock
          </p>
        </div>
      </div>

      <Tabs defaultValue="products" className="space-y-4">
        <TabsList>
          <TabsTrigger value="products" className="gap-2">
            <Package className="h-4 w-4" />
            Productos
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-2">
            <Tags className="h-4 w-4" />
            Categorías
          </TabsTrigger>
          <TabsTrigger value="stock" className="gap-2">
            <ArrowRightLeft className="h-4 w-4" />
            Movimientos
          </TabsTrigger>
        </TabsList>

        {/* ===================== PRODUCTS TAB ===================== */}
        <TabsContent value="products" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nombre o SKU..."
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                    className="pl-9"
                  />
                </div>
                <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v === '__all__' ? '' : v); setCurrentPage(1); }}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                    <SelectValue placeholder="Todas las categorías" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Todas las categorías</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant={lowStockFilter ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => { setLowStockFilter(!lowStockFilter); setCurrentPage(1); }}
                  className="shrink-0"
                >
                  <ArrowUpDown className="mr-2 h-4 w-4" />
                  Stock Bajo
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductFormOpen(true);
                  }}
                  className="shrink-0"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Nuevo Producto
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Products Table */}
          <Card>
            <CardContent className="p-0">
              {loadingProducts ? (
                <div className="p-6 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : paginatedProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Package className="h-12 w-12 text-muted-foreground/50" />
                  <p className="mt-4 text-sm text-muted-foreground">
                    No se encontraron productos
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => {
                      setEditingProduct(null);
                      setProductFormOpen(true);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Crear Producto
                  </Button>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[50px]">Img</TableHead>
                          <TableHead className="w-[100px]">SKU</TableHead>
                          <TableHead>Nombre</TableHead>
                          <TableHead>Categoría</TableHead>
                          <TableHead className="text-right">P. Compra</TableHead>
                          <TableHead className="text-right">P. Venta</TableHead>
                          <TableHead className="text-center">Stock</TableHead>
                          <TableHead className="text-center">Stock Mín</TableHead>
                          <TableHead className="text-center">Unidad</TableHead>
                          <TableHead className="text-right w-[80px]">Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedProducts.map((product) => {
                          const isLowStock = product.stock <= product.minStock;
                          const isOutOfStock = product.stock === 0;
                          return (
                            <TableRow key={product.id}>
                              <TableCell>
                                <div className="h-10 w-10 shrink-0 rounded-md border overflow-hidden bg-muted/30">
                                  {product.imageUrl ? (
                                    <img
                                      src={product.imageUrl}
                                      alt={product.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center">
                                      <Package className="h-4 w-4 text-muted-foreground/40" />
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="font-mono text-xs">
                                {product.sku}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div>
                                    <p className="font-medium text-sm">{product.name}</p>
                                    {product.description && (
                                      <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                                        {product.description}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary" className="text-xs">
                                  {product.category?.name || 'Sin categoría'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right text-sm">
                                {formatCurrency(product.purchasePrice)}
                              </TableCell>
                              <TableCell className="text-right text-sm font-medium">
                                {formatCurrency(product.salePrice)}
                              </TableCell>
                              <TableCell className="text-center">
                                {isOutOfStock ? (
                                  <Badge variant="destructive" className="text-xs">
                                    {product.stock}
                                  </Badge>
                                ) : isLowStock ? (
                                  <Badge variant="outline" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 text-xs">
                                    {product.stock}
                                  </Badge>
                                ) : (
                                  <span className="text-sm font-medium">{product.stock}</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center text-sm text-muted-foreground">
                                {product.minStock}
                              </TableCell>
                              <TableCell className="text-center text-sm capitalize">
                                {product.unit}
                              </TableCell>
                              <TableCell className="text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setEditingProduct(product);
                                        setProductFormOpen(true);
                                      }}
                                    >
                                      <Edit className="mr-2 h-4 w-4" />
                                      Editar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="text-destructive"
                                      onClick={() => {
                                        setDeletingItem({ type: 'product', id: product.id, name: product.name });
                                        setDeleteDialogOpen(true);
                                      }}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Eliminar
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t px-4 py-3">
                      <p className="text-sm text-muted-foreground">
                        Mostrando {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, products.length)} de {products.length} productos
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage((p) => p - 1)}
                        >
                          Anterior
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage((p) => p + 1)}
                        >
                          Siguiente
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===================== CATEGORIES TAB ===================== */}
        <TabsContent value="categories" className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setEditingCategory(null);
                setCategoryFormOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Nueva Categoría
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.length === 0 ? (
              <Card className="col-span-full">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Tags className="h-12 w-12 text-muted-foreground/50" />
                  <p className="mt-4 text-sm text-muted-foreground">
                    No hay categorías registradas
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => {
                      setEditingCategory(null);
                      setCategoryFormOpen(true);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Crear Categoría
                  </Button>
                </CardContent>
              </Card>
            ) : (
              categories.map((cat) => (
                <Card key={cat.id} className="group relative overflow-hidden">
                  {/* Category Image */}
                  {cat.imageUrl ? (
                    <div className="h-32 w-full overflow-hidden">
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <div className="h-32 w-full bg-muted/30 flex items-center justify-center">
                      <Tags className="h-10 w-10 text-muted-foreground/30" />
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{cat.name}</CardTitle>
                        {cat.description && (
                          <CardDescription className="mt-1 line-clamp-2">
                            {cat.description}
                          </CardDescription>
                        )}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingCategory(cat);
                              setCategoryFormOpen(true);
                            }}
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => {
                              setDeletingItem({ type: 'category', id: cat.id, name: cat.name });
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {cat._count?.products ?? 0} productos
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* ===================== STOCK MOVEMENTS TAB ===================== */}
        <TabsContent value="stock" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="space-y-1.5 flex-1">
                  <Label className="text-xs">Tipo</Label>
                  <Select value={movementTypeFilter} onValueChange={(v) => setMovementTypeFilter(v === '__all__' ? '' : v)}>
                    <SelectTrigger className="w-full sm:w-[160px]">
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">Todos</SelectItem>
                      <SelectItem value="entry">Entrada</SelectItem>
                      <SelectItem value="exit">Salida</SelectItem>
                      <SelectItem value="adjustment">Ajuste</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Desde</Label>
                  <Input
                    type="date"
                    value={movementDateFrom}
                    onChange={(e) => setMovementDateFrom(e.target.value)}
                    className="w-full sm:w-[160px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Hasta</Label>
                  <Input
                    type="date"
                    value={movementDateTo}
                    onChange={(e) => setMovementDateTo(e.target.value)}
                    className="w-full sm:w-[160px]"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => setStockAdjustmentOpen(true)}
                  className="shrink-0"
                >
                  <ArrowRightLeft className="mr-2 h-4 w-4" />
                  Ajustar Stock
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Movements Table */}
          <Card>
            <CardContent className="p-0">
              {loadingMovements ? (
                <div className="p-6 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : movements.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <ArrowRightLeft className="h-12 w-12 text-muted-foreground/50" />
                  <p className="mt-4 text-sm text-muted-foreground">
                    No hay movimientos de stock registrados
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead className="text-center">Tipo</TableHead>
                        <TableHead className="text-right">Cantidad</TableHead>
                        <TableHead>Motivo</TableHead>
                        <TableHead>Referencia</TableHead>
                        <TableHead className="text-right">Fecha</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {movements.map((movement) => {
                        const typeConfig = movementTypeConfig[movement.type] || movementTypeConfig.adjustment;
                        return (
                          <TableRow key={movement.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium text-sm">
                                  {movement.product?.name || 'N/A'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {movement.product?.sku}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className={typeConfig.className + ' text-xs'}>
                                {typeConfig.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              <span className={movement.quantity > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                                {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                              {movement.reason || '-'}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {movement.reference || '-'}
                            </TableCell>
                            <TableCell className="text-right text-sm text-muted-foreground">
                              {formatDateTime(movement.createdAt)}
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
        </TabsContent>
      </Tabs>

      {/* Product Form Dialog */}
      <ProductForm
        open={productFormOpen}
        onOpenChange={setProductFormOpen}
        product={editingProduct}
        categories={categories}
        onSuccess={() => {
          fetchProducts();
          fetchCategories();
        }}
      />

      {/* Category Form Dialog */}
      <CategoryForm
        open={categoryFormOpen}
        onOpenChange={setCategoryFormOpen}
        category={editingCategory}
        onSuccess={fetchCategories}
      />

      {/* Stock Adjustment Dialog */}
      <StockAdjustmentForm
        open={stockAdjustmentOpen}
        onOpenChange={setStockAdjustmentOpen}
        products={products}
        onSuccess={() => {
          fetchProducts();
          fetchMovements();
        }}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Confirmar Eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar &quot;{deletingItem?.name}&quot;?
              Esta acción desactivará el registro.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleteLoading}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteLoading}
            >
              {deleteLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
