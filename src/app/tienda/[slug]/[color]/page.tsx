import { ProductPage, productMetadata, productParams } from "../product-page";

export const dynamicParams = false;

export function generateStaticParams() {
  return productParams(true);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; color: string }> }) {
  const { slug, color } = await params;
  return productMetadata(slug, color);
}

export default async function Page({ params }: { params: Promise<{ slug: string; color: string }> }) {
  const { slug, color } = await params;
  return <ProductPage slug={slug} colorId={color} />;
}
