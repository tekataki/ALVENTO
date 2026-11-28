import { ProductPage, productMetadata, productParams } from "./product-page";

export const dynamicParams = false;

export function generateStaticParams() {
  return productParams(false);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return productMetadata(slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ProductPage slug={slug} />;
}
