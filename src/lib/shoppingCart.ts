import { parseProductSizes } from "@/lib/productSizes";

export type ShoppingCartItem = {
  productId: string;
  name: string;
  image: string;
  priceLabel: string;
  size: string;
  sizes: string[];
  quantity: number;
};

const CART_STORAGE_KEY = "brandhub_cart_v1";

function isStoredCartItem(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readShoppingCart(): ShoppingCartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item): ShoppingCartItem[] => {
      if (!isStoredCartItem(item)) return [];
      const stored = item;
      if (
        typeof stored.productId !== "string" ||
        typeof stored.name !== "string" ||
        typeof stored.image !== "string" ||
        typeof stored.priceLabel !== "string" ||
        typeof stored.quantity !== "number" ||
        !Number.isInteger(stored.quantity) ||
        stored.quantity < 1
      ) return [];
      return [{
        productId: stored.productId,
        name: stored.name,
        image: stored.image,
        priceLabel: stored.priceLabel,
        size: typeof stored.size === "string" ? stored.size : "",
        sizes: parseProductSizes(stored.sizes),
        quantity: stored.quantity,
      }];
    });
  } catch {
    return [];
  }
}

export function writeShoppingCart(items: ShoppingCartItem[]) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("brandhub-cart-changed"));
}

export function addShoppingCartItem(item: Omit<ShoppingCartItem, "quantity">) {
  const cart = readShoppingCart();
  const existing = cart.find((line) => line.productId === item.productId && line.size === item.size && line.image === item.image);
  if (existing) return false;
  cart.push({ ...item, quantity: 1 });
  writeShoppingCart(cart);
  return true;
}
