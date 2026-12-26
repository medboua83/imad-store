import { PolicyPage } from "@/components/store/PolicyPage";
export const dynamic = "force-dynamic";
export const metadata = { title: "التوصيل والدفع", description: "تعرّفوا على رسوم التوصيل وشروط الشحن المجاني والمدة المتوقعة وطرق الدفع المتاحة قبل تأكيد الطلب.", alternates: { canonical: "/delivery" } };
export default function Page() {
    return <PolicyPage kind="delivery" />;
}
