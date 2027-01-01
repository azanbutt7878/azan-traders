import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import type { Category, Product, ProductSpec } from '../types.ts';
import { api } from '../lib/api.ts';
import { SafeImage } from './SafeImage.tsx';

interface AdminProductFormProps {
  token: string;
  categories: Category[];
  initialProduct: Product | null;
  onCancel: () => void;
  onSaved: (product: Product) => void;
}

export function AdminProductForm({
  token,
  categories,
  initialProduct,
  onCancel,
  onSaved,
}: AdminProductFormProps) {
  const [name, setName] = useState(initialProduct?.name || '');
  const [sku, setSku] = useState(initialProduct?.sku || '');
  const [categoryId, setCategoryId] = useState(initialProduct?.categoryId || categories[0]?.id || '');
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory || '');
  const [pricePkr, setPricePkr] = useState(String(initialProduct?.pricePkr ?? ''));
  const [compareAtPricePkr, setCompareAtPricePkr] = useState(
    initialProduct?.compareAtPricePkr ? String(initialProduct.compareAtPricePkr) : ''
  );
  const [stock, setStock] = useState(String(initialProduct?.stock ?? 10));
  const [lowStockThreshold, setLowStockThreshold] = useState(String(initialProduct?.lowStockThreshold ?? 3));
  const [dimensions, setDimensions] = useState(initialProduct?.dimensions || '');
  const [material, setMaterial] = useState(initialProduct?.material || '');
  const [color, setColor] = useState(initialProduct?.color || '');
  const [finish, setFinish] = useState(initialProduct?.finish || '');
  const [warranty, setWarranty] = useState(initialProduct?.warranty || '');
  const [shortDescription, setShortDescription] = useState(initialProduct?.shortDescription || '');
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [images, setImages] = useState<string[]>(initialProduct?.images || []);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [specs, setSpecs] = useState<ProductSpec[]>(
    initialProduct?.specifications || [{ label: '', value: '' }]
  );
  const [isFragile, setIsFragile] = useState(initialProduct?.isFragile ?? true);
  const [isFeatured, setIsFeatured] = useState(initialProduct?.isFeatured ?? false);
  const [isBestSeller, setIsBestSeller] = useState(initialProduct?.isBestSeller ?? false);
  const [isNewArrival, setIsNewArrival] = useState(initialProduct?.isNewArrival ?? true);
  const [isDemo, setIsDemo] = useState(initialProduct?.isDemo ?? false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedCategory = categories.find((c) => c.id === categoryId);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError('');
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files).slice(0, 6)) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          throw new Error('Only JPEG, PNG, and WebP images are supported.');
        }
        if (file.size > 4 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds the 4 MB upload limit.`);
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Could not read file.'));
          reader.readAsDataURL(file);
        });
        const { url } = await api.uploadImage(token, dataUrl);
        uploadedUrls.push(url);
      }
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 8));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed].slice(0, 8));
    setNewImageUrl('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    const payload: Partial<Product> = {
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      categoryId,
      subcategory: subcategory.trim() || selectedCategory?.subcategories[0] || 'General',
      pricePkr: Number(pricePkr) || 0,
      compareAtPricePkr: compareAtPricePkr ? Number(compareAtPricePkr) : null,
      stock: Number(stock) || 0,
      lowStockThreshold: Number(lowStockThreshold) || 3,
      dimensions: dimensions.trim(),
      material: material.trim(),
      color: color.trim(),
      finish: finish.trim(),
      warranty: warranty.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      images,
      specifications: specs.filter((s) => s.label.trim() && s.value.trim()),
      isFragile,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isDemo,
    };

    try {
      const result = initialProduct
        ? await api.updateProduct(token, initialProduct.id, payload)
        : await api.createProduct(token, payload);
      onSaved(result.product);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full h-10 px-3 bg-white border border-[#C7D0CF] text-sm text-[#172D29] focus:outline-none focus:border-[#172D29]';

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#C7D0CF]/80 p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between border-b border-[#ECE8DF] pb-4">
        <h2 className="font-display text-2xl text-[#172D29]">
          {initialProduct ? 'Edit Product' : 'Add New Product'}
        </h2>
        <button type="button" onClick={onCancel} className="p-2 text-[#52605C] hover:text-[#172D29] cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#172D29] mb-1">Product Name *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">SKU *</label>
          <input required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="AT-CM-205" className={inputClass} />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Category *</label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Subcategory</label>
          <input
            value={subcategory}
            onChange={(e) => setSubcategory(e.target.value)}
            list="subcat-options"
            placeholder="e.g., Wall-Hung, Floating"
            className={inputClass}
          />
          <datalist id="subcat-options">
            {selectedCategory?.subcategories.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Price (PKR) *</label>
          <input type="number" min="0" required value={pricePkr} onChange={(e) => setPricePkr(e.target.value)} className={`${inputClass} tabular-nums`} />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Compare-At / Original Price (Optional)</label>
          <input type="number" min="0" value={compareAtPricePkr} onChange={(e) => setCompareAtPricePkr(e.target.value)} className={`${inputClass} tabular-nums`} />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Stock Quantity *</label>
          <input type="number" min="0" required value={stock} onChange={(e) => setStock(e.target.value)} className={`${inputClass} tabular-nums`} />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Low-Stock Alert Threshold</label>
          <input type="number" min="0" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} className={`${inputClass} tabular-nums`} />
        </div>
      </div>

      {/* Product Attributes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Dimensions</label>
          <input value={dimensions} onChange={(e) => setDimensions(e.target.value)} placeholder="535 × 365 × 360 mm" className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Material</label>
          <input value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="Vitreous China Ceramic" className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Colour</label>
          <input value={color} onChange={(e) => setColor(e.target.value)} placeholder="Alpine White" className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Finish</label>
          <input value={finish} onChange={(e) => setFinish(e.target.value)} placeholder="Matte Glaze" className={inputClass} />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#172D29] mb-1">Warranty</label>
          <input value={warranty} onChange={(e) => setWarranty(e.target.value)} placeholder="10 Years Ceramic Glaze" className={inputClass} />
        </div>
      </div>

      {/* Descriptions */}
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Short Description</label>
          <input value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#172D29] mb-1">Full Product Description</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 bg-white border border-[#C7D0CF] text-sm text-[#172D29] focus:outline-none focus:border-[#172D29]"
          />
        </div>
      </div>

      {/* Multiple Product Photographs */}
      <div className="space-y-3 border-t border-[#ECE8DF] pt-5">
        <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#52605C]">
          Product Photographs ({images.length}/8)
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <label className="h-10 px-4 bg-[#F5F3ED] border border-[#172D29]/30 text-xs font-medium text-[#172D29] hover:border-[#172D29] inline-flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload JPEG / PNG / WebP'}</span>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="sr-only" disabled={uploading} />
          </label>
          <div className="flex flex-1 min-w-[240px] gap-2">
            <input
              type="url"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              placeholder="Or paste HTTPS image URL..."
              className={inputClass}
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="h-10 px-4 bg-[#263C4A] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              Add URL
            </button>
          </div>
        </div>
        {images.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 pt-2">
            {images.map((img, idx) => (
              <div key={`${img}-${idx}`} className="relative aspect-[4/3] bg-[#ECE8DF] border border-[#C7D0CF]">
                <SafeImage src={img} alt={`Product photo ${idx + 1}`} />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remove photograph"
                  className="absolute top-1 right-1 w-6 h-6 bg-[#172D29] text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Technical Specifications */}
      <div className="space-y-3 border-t border-[#ECE8DF] pt-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#52605C]">
            Technical Specifications
          </span>
          <button
            type="button"
            onClick={() => setSpecs((prev) => [...prev, { label: '', value: '' }])}
            className="text-xs text-[#172D29] font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Spec Row
          </button>
        </div>
        <div className="space-y-2">
          {specs.map((spec, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <input
                value={spec.label}
                onChange={(e) =>
                  setSpecs((prev) => prev.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)))
                }
                placeholder="Label (e.g., Trap Style)"
                className={`${inputClass} col-span-5`}
              />
              <input
                value={spec.value}
                onChange={(e) =>
                  setSpecs((prev) => prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s)))
                }
                placeholder="Value (e.g., S-Trap 300mm)"
                className={`${inputClass} col-span-6`}
              />
              <button
                type="button"
                onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Remove spec"
                className="col-span-1 h-10 flex items-center justify-center text-[#52605C] hover:text-[#7A2E2E] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Flags */}
      <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-[#ECE8DF] pt-5 text-xs text-[#172D29]">
        {[
          { label: 'Fragile Sanitary Ware (adds crating fee)', checked: isFragile, set: setIsFragile },
          { label: 'Featured on Homepage', checked: isFeatured, set: setIsFeatured },
          { label: 'Best Seller', checked: isBestSeller, set: setIsBestSeller },
          { label: 'New Arrival', checked: isNewArrival, set: setIsNewArrival },
          { label: 'Mark as Demo Item', checked: isDemo, set: setIsDemo },
        ].map((opt) => (
          <label key={opt.label} className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={opt.checked}
              onChange={(e) => opt.set(e.target.checked)}
              className="accent-[#172D29] w-4 h-4"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>

      {error && (
        <div role="alert" className="p-3 bg-[#7A2E2E]/10 border border-[#7A2E2E]/30 text-xs text-[#7A2E2E]">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-11 px-5 border border-[#C7D0CF] text-xs font-semibold uppercase tracking-[0.06em] text-[#52605C] hover:text-[#172D29] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || uploading}
          className="h-11 px-7 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.08em] hover:bg-[#263C4A] disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving...' : initialProduct ? 'Save Changes' : 'Publish Product'}
        </button>
      </div>
    </form>
  );
}
