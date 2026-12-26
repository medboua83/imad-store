import { PolicyPage } from "@/components/store/PolicyPage";
export const dynamic = "force-dynamic";
export const metadata = { title: "الاستبدال والإرجاع", description: "راجعوا خطوات الاستبدال والإرجاع ومدّة تقديم الطلب ورسوم الإرجاع وكيفية التواصل مع المتجر.", alternates: { canonical: "/returns" } };
export default function Page() {
    return <PolicyPage kind="returns" />;
}
