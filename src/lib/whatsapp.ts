type ProductWhatsAppDetails = {
  name: string;
  category?: string;
  description?: string;
  price?: string;
  specifications?: Record<string, string>;
  applications?: string[];
};

export function buildProductWhatsAppMessage({
  name,
  category,
  description,
  price,
  specifications,
  applications,
}: ProductWhatsAppDetails) {
  const lines = [
    "Hello Brand Hub!",
    "I want to enquire about this product:",
    "",
    `Product Name: ${name}`,
  ];

  if (category) lines.push(`Category: ${category}`);
  if (description) lines.push(`Description: ${description}`);
  if (price) lines.push(`Price: ${price}`);
  if (specifications) {
    const specificationLines = Object.entries(specifications)
      .filter(([, value]) => value.trim())
      .map(([key, value]) => `${key}: ${value}`);
    if (specificationLines.length) {
      lines.push("Specifications:");
      lines.push(...specificationLines.map((line) => `- ${line}`));
    }
  }
  if (applications?.length) {
    lines.push(`Applications: ${applications.join(", ")}`);
  }

  lines.push("", "Please share availability and current pricing.");
  return lines.join("\n");
}
