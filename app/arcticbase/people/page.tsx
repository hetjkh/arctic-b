import type { Metadata } from "next";
import { ArcticPeoplePage } from "../../components/arcticbase/people-page";

export const metadata: Metadata = {
  title: "People — Arctic Base",
  description: "The designers, builders and storytellers behind Arctic Base Creative Studio.",
  robots: { index: false, follow: false },
};

export default function ArcticbasePeople() {
  return <ArcticPeoplePage />;
}
