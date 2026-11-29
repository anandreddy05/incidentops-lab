
import ProductDetailsPage from "./product-details-client";

export const instant = false;

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function Page({ params }: PageProps) {
  const { id } = await params;

  return <ProductDetailsPage productId={id} />;
}
