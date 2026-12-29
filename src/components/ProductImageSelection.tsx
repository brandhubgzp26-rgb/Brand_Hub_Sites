"use client";

import { createContext, ReactNode, useContext, useState } from "react";

type ProductImageSelection = {
  selectedImage: string;
  setSelectedImage: (image: string) => void;
};

const ProductImageSelectionContext = createContext<ProductImageSelection | null>(null);

export function ProductImageSelectionProvider({ initialImage, children }: { initialImage: string; children: ReactNode }) {
  const [selectedImage, setSelectedImage] = useState(initialImage);
  return (
    <ProductImageSelectionContext.Provider value={{ selectedImage, setSelectedImage }}>
      {children}
    </ProductImageSelectionContext.Provider>
  );
}

export function useProductImageSelection() {
  const selection = useContext(ProductImageSelectionContext);
  if (!selection) throw new Error("Product image selection must be used within its provider.");
  return selection;
}
