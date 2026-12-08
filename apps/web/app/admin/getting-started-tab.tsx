"use client";
import { useContext } from "react";
import { StoreReadiness } from "./store-readiness";
import { AdminAccessContext, allowedAdminTab } from "./admin-access";
import { useAdminLocale } from "./admin-locale";

export default function GettingStartedTab() {
  const { t } = useAdminLocale();
  const access = useContext(AdminAccessContext);
  const manual = [
    {
      title: "Recevoir les e-mails",
      detail:
        "Vérifiez dans votre boîte la réception des invitations et des liens de récupération. Une connexion SMTP enregistrée ne suffit pas.",
      tab: "mail",
      action: "Ouvrir E-mails et SMTP",
    },
    {
      title: "Vérifier vos informations commerciales",
      detail:
        "Faites valider le nom et l’adresse du vendeur, les délais de livraison, les retours et la confidentialité propres à votre activité.",
      tab: "content",
      action: "Ouvrir le contenu du site",
    },
    {
      title: "Tester avant la remise",
      detail:
        "Vérifiez le catalogue et la lisibilité sur vos téléphones et tablettes. Les essais de commande, de caisse et de retour se font sur une démonstration isolée.",
      tab: "products",
      action: "Ouvrir les produits",
    },
  ];
  return (
    <div className="store-onboarding">
      <section className="admin-panel">
        <h2>{t("Votre boutique, vos repères")}</h2>
        <p>
          {t(
            "Suivez les étapes dans les écrans habituels. Le bilan se met à jour quand vous le relisez ; aucune case ne valide un réglage à votre place.",
          )}
        </p>
        <p className="admin-muted">
          {t(
            "Le CRM, Meta et le transporteur se configurent séparément selon vos besoins. Une boutique autonome peut démarrer sans CRM.",
          )}
        </p>
      </section>
      <StoreReadiness active onboarding />
      <section className="admin-panel">
        <h2>{t("À vérifier personnellement avant la remise")}</h2>
        <p className="admin-muted">
          {t(
            "Ces essais réels complètent le bilan technique. Ils ne sont pas cochés automatiquement.",
          )}
        </p>
        <ul className="store-onboarding-manual">
          {manual.map((item) => (
            <li key={item.tab}>
              <h3>{t(item.title)}</h3>
              <p>{t(item.detail)}</p>
              {allowedAdminTab(access, item.tab) ? (
                <a href={"/admin?tab=" + item.tab}>{t(item.action)}</a>
              ) : (
                <p className="admin-muted">{t("Un administrateur peut ouvrir ce réglage.")}</p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
