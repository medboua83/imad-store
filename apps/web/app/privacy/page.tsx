import { PolicyPage } from "@/components/store/PolicyPage";
export const dynamic = "force-dynamic";
export const metadata = { title: "الخصوصية", description: "تعرّفوا على كيفية استخدام بيانات الطلب والتوصيل، وخياراتكم بشأن قياس الإعلانات وحماية خصوصيتكم.", alternates: { canonical: "/privacy" } };
export default function Page() {
    return <PolicyPage kind="privacy" />;
}
