import { publicBranding } from "@/lib/server-api";
import { BrandContactDetails } from "@/components/store/BrandContactDetails";
import Link from "next/link";
import { ShoppingQuestions } from "@/components/store/ShoppingQuestions";
import { ContactWhatsAppButton } from "@/components/store/ContactWhatsAppButton";
import { publicSettings } from "@/lib/server-api";
import { storeContacts } from "@imad-store/shared";
import { PackageCheck, RotateCcw, CircleHelp } from "lucide-react";

export const metadata = { title: "تواصلوا معنا", description: "تواصلوا مع فريق المتجر للاستفسار عن منتج أو مقاس أو متابعة طلبكم عبر وسائل التواصل المتاحة.", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  // Render the current contact before the browser positions a direct link to #questions.
  const brand = await publicBranding();
  const settings = await publicSettings().catch(() => null);
  const whatsappUrl = settings ? storeContacts(settings).whatsappUrl : "";
  return (
    <section className="page-shell contact-page" dir="rtl">
      <div className="contact-intro">
        <p className="contact-eyebrow">{brand.name} · نحن هنا للمساعدة</p>
        <h1>تواصلوا معنا</h1>
        <p>للاستفسار عن المنتجات أو متابعة طلبكم، راجعوا وسائل التواصل مع فريق {brand.name} أسفل الصفحة.</p>
        <BrandContactDetails />
        <ContactWhatsAppButton initialHref={whatsappUrl} />
        <p className="contact-service-note">لتسهيل المساعدة، أرسلوا اسم المنتج أو مرجع الطلب مع رسالتكم.</p>
      </div>
      <nav className="contact-shortcuts" aria-label="مساعدة سريعة">
        <Link href="/delivery">
          <PackageCheck size={24} aria-hidden="true" />
          <span>
            <strong>التوصيل والدفع</strong>
            <small>الرسوم والمدة قبل تأكيد الطلب</small>
          </span>
        </Link>
        <Link href="/returns">
          <RotateCcw size={24} aria-hidden="true" />
          <span>
            <strong>الاستبدال والإرجاع</strong>
            <small>المدة والخطوات ورسوم الإرجاع</small>
          </span>
        </Link>
        <Link href="#questions">
          <CircleHelp size={24} aria-hidden="true" />
          <span>
            <strong>أسئلة قبل الطلب</strong>
            <small>المقاس واللون وطريقة الطلب</small>
          </span>
        </Link>
      </nav>
      <ShoppingQuestions />
      <Link href="/shop" className="contact-back">
        العودة إلى المتجر
      </Link>
    </section>
  );
}
