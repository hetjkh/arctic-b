import type { Metadata } from "next";
import { ArcticServicesPage } from "../../components/arcticbase/services-page";

export const metadata: Metadata = {
  title: "Services — Arctic Base",
  description: "Web, brand, graphic, social and film — five disciplines under one creative atelier.",
  robots: { index: false, follow: false },
};

export default function ArcticbaseServices() {
  return <ArcticServicesPage />;
}
