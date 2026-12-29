"use client";

import { ArrowRight, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addShoppingCartItem, readShoppingCart } from "@/lib/shoppingCart";
import { parseProductPrice } from "@/lib/orders";
import { parseProductSizes } from "@/lib/productSizes";
import { useProductImageSelection } from "@/components/ProductImageSelection";

export default function AddToCartButton({ product }: { product: { databaseId?: string; name: string; image: string; pricePerMeter: string; sizes: string[] } }) {
  const router = useRouter();
  const [alreadyInCart, setAlreadyInCart] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const { selectedImage } = useProductImageSelection();
  const cartImage = selectedImage || product.image;
  const priceReady = Boolean(product.databaseId) && parseProductPrice(product.pricePerMeter) !== null;
  const sizes = parseProductSizes(product.sizes);
  const canPurchase = priceReady && Boolean(selectedSize) && sizes.includes(selectedSize);

  useEffect(() => {
    const refreshCartState = () => {
      setAlreadyInCart(Boolean(product.databaseId && selectedSize && readShoppingCart().some(
        (item) => item.productId === product.databaseId && item.size === selectedSize && item.image === cartImage,
      )));
    };
    refreshCartState();
    window.addEventListener("brandhub-cart-changed", refreshCartState);
    window.addEventListener("storage", refreshCartState);
    return () => {
      window.removeEventListener("brandhub-cart-changed", refreshCartState);
      window.removeEventListener("storage", refreshCartState);
    };
  }, [product.databaseId, selectedSize, cartImage]);

  const addSelectedItem = () => {
    if (!product.databaseId || !selectedSize || !sizes.includes(selectedSize)) return;
    addShoppingCartItem({ productId: product.databaseId, name: product.name, image: cartImage, priceLabel: product.pricePerMeter, size: selectedSize, sizes });
  };

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-slate-900">Select size <span className="text-red-600">*</span></legend>
        {sizes.length ? (
          <div role="radiogroup" aria-label="Product size" className="flex flex-wrap gap-2">
            {sizes.map((size) => (
              <label key={size} className={`cursor-pointer rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${selectedSize === size ? "border-primary bg-primary text-white" : "border-slate-200 text-slate-700 hover:border-primary"}`}>
                <input
                  type="radio"
                  name="product-size"
                  value={size}
                  checked={selectedSize === size}
                  onChange={() => setSelectedSize(size)}
                  className="sr-only"
                />
                {size}
              </label>
            ))}
          </div>
        ) : <p className="text-sm text-slate-500">No sizes are currently available for this product.</p>}
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={!canPurchase || alreadyInCart}
          onClick={() => {
            addSelectedItem();
            setAlreadyInCart(true);
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-accent px-3 py-4 text-sm font-bold text-white transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-slate-300 sm:px-4"
          title={!product.databaseId ? "This product is not available for checkout right now." : !priceReady ? "This product needs a clear numeric price before checkout." : !sizes.length ? "This product has no available sizes." : !selectedSize ? "Choose a size before adding this product to your cart." : alreadyInCart ? "This size and image are already in your cart." : undefined}
        >
          <ShoppingCart size={18} />{alreadyInCart ? "Added to cart" : "Add to cart"}
        </button>
        <button
          type="button"
          disabled={!canPurchase}
          onClick={() => {
            addSelectedItem();
            router.push("/cart");
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-4 text-sm font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:bg-slate-300 sm:px-4"
          title={!product.databaseId ? "This product is not available for checkout right now." : !priceReady ? "This product needs a clear numeric price before checkout." : !sizes.length ? "This product has no available sizes." : !selectedSize ? "Choose a size before buying this product." : undefined}
        >
          Buy now <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
